# Backend guide (`apps/api`)

Express 5 + TypeScript, organised by feature.

## Folder map

```text
src/
  config/       env.ts (validated config), logger.ts, cookies.ts
  errors/       AppError + subclasses (BadRequest, Unauthorized, Forbidden, NotFound, Conflict…)
  middlewares/  requestId, requestLogger, validate, authenticate, authorize, csrf, rate-limit, errorHandler
  modules/
    auth/       routes, controller, service, session.repository, token.service, validators, types
    users/      routes, controller, service, repository, mapper, validators, types
    health/     liveness + readiness
    examples/   demo module (no database)
  routes/       index.ts mounts every module under /api/v1
  sockets/      Socket.IO server, auth middleware, handlers
  docs/         OpenAPI document
  utils/        api-response, crypto, password, duration
  container.ts  composition root (wires repositories → services)
  app.ts        builds the Express app (no listen, so tests can use it)
  server.ts     loads env, connects DB, starts HTTP + Socket.IO, graceful shutdown
```

## The layers

```text
Routes → Controllers → Services → Repositories → Database
```

| Layer        | Job                                                    | Must NOT                               |
| ------------ | ------------------------------------------------------ | -------------------------------------- |
| Routes       | Map URL + method to middleware and a controller        | Contain logic                          |
| Controllers  | Read `req`, call one service method, send the response | Touch Prisma or contain business rules |
| Services     | Business rules; throw `AppError`s; return DTOs         | Know about `req`/`res`                 |
| Repositories | Prisma queries                                         | Contain business rules                 |

Services receive their dependencies as arguments (`createUserService({ users })`), so unit tests can pass in-memory fakes.

## Create a new module (example: `projects`)

1. **Schema** (`packages/database/prisma/schema.prisma`): add a model, then `npm run db:migrate -- --name add_projects`. See [database-guide.md](database-guide.md).
2. **Contracts** (`packages/shared/src/types/project.ts`): `export interface ProjectDto { id: string; name: string; createdAt: string }` and export it from `types/index.ts`.
3. **Validation** (`packages/validation/src/projects.ts`): `export const createProjectSchema = z.strictObject({ name: z.string().trim().min(1).max(100) })` and export it.
4. **Module files** in `apps/api/src/modules/projects/`:

   ```ts
   // projects.repository.ts
   export function createProjectRepository(prisma: PrismaClient) {
     return {
       create: (data: { name: string; ownerId: string }) => prisma.project.create({ data }),
       listByOwner: (ownerId: string) => prisma.project.findMany({ where: { ownerId } }),
     };
   }
   export type ProjectRepository = ReturnType<typeof createProjectRepository>;

   // projects.service.ts
   export function createProjectService({ projects }: { projects: ProjectRepository }) {
     return {
       async create(ownerId: string, input: CreateProjectInput): Promise<ProjectDto> {
         return toProjectDto(await projects.create({ ...input, ownerId }));
       },
     };
   }

   // projects.controller.ts
   export function createProjectController(service: ProjectService) {
     return {
       async create(req: Request<ParamsDictionary, unknown, CreateProjectInput>, res: Response) {
         sendSuccess(res, await service.create(req.auth!.userId, req.body), 201);
       },
     };
   }

   // projects.routes.ts
   export function createProjectRouter({ projectService, tokens }) {
     const router = Router();
     const controller = createProjectController(projectService);
     router.use(authenticate(tokens));
     router.post('/', validate({ body: createProjectSchema }), controller.create);
     return router;
   }
   ```

5. **Wire it**: create the repository and service in `src/container.ts`, mount the router in `src/routes/index.ts` (`router.use('/projects', createProjectRouter(...))`).
6. **Document** it in `src/docs/openapi.ts` and add a request to the Postman collection.
7. **Test** it: a service unit test with fakes and an integration test with Supertest.

## Validation

- **Bodies**: `validate({ body: schema })` parses `req.body` and replaces it with the typed result; invalid input → `400 VALIDATION_ERROR` with field `details`.
- **Query strings**: parse in the controller: `const query = listUsersQuerySchema.parse(req.query)`. A `ZodError` also becomes a 400. (Express 5 query typing makes this the cleanest typed option.)

## Errors

Throw, never `res.status(…).json(…)` by hand:

```ts
throw new NotFoundError('Project not found'); // 404 NOT_FOUND
throw new ConflictError('Name already used'); // 409 CONFLICT
throw new ForbiddenError(); // 403 FORBIDDEN
```

Express 5 forwards errors from `async` handlers automatically. The `errorHandler` also maps Zod errors, Prisma unique violations (`P2002` → 409) and malformed JSON. Unknown errors become `500 INTERNAL_ERROR` with the message hidden and the stack logged.

## Responses

```ts
sendSuccess(res, dto); // { success: true, data }
sendSuccess(res, dto, 201);
sendPaginated(res, items, pagination); // { success: true, data: [...], meta: { pagination } }
sendNoContent(res); // 204
```

Use `buildPaginationMeta` and `toSkipTake` from `@repo/shared` for pagination.

## Logging

Use the injected `logger` (pino): `logger.info({ userId }, 'Project created')`. Logs are pretty in development and JSON in production. Every line includes the request id (`X-Request-Id`). Authorization headers, cookies and fields named `password`, `token`, `accessToken`, `refreshToken`, `secret` are redacted. Never log request bodies of auth endpoints.

## Configuration

All env variables are validated by `src/config/env.ts` at startup; the server prints every problem and exits if something is wrong. To add a variable: extend the schema, map it into `AppConfig`, add it to `apps/api/.env.example` and, if needed, to `globalPassThroughEnv` in `turbo.json`.

## Real-time (Socket.IO)

- The server is created in `src/sockets/index.ts` on the same port as the API.
- `socketAuth` verifies the access token from `handshake.auth.token`. Errors: `unauthorized` or `token_expired` (the client refreshes and reconnects). When the token expires during a connection the server emits `auth:expired` and disconnects.
- Each socket joins `user:<id>` and `role:<ROLE>` rooms (one per role held). Target users with `io.to(rooms.user(id)).emit(...)`.
- Protected events check `socket.data.roles` **on the server** (see `notification:broadcast`).

### Extending real-time

1. Add the event signatures to `ServerToClientEvents` / `ClientToServerEvents` in `packages/shared/src/sockets/events.ts`.
2. Create `src/sockets/handlers/<feature>.handlers.ts` (copy `demo.handlers.ts`): validate payloads with Zod, check permissions, reply with an ack.
3. Register it in `src/sockets/index.ts`.
4. To push events from REST code (e.g. after creating a record), pass the `io` instance into the service that needs it, or create a small `notifications` service that wraps `io.to(room).emit(...)`.

Scaling to several API instances requires a Socket.IO adapter (e.g. Redis) and a shared rate-limit store. They are intentionally not included; see [deployment-guide.md](deployment-guide.md).

## Lifecycle

`server.ts` connects to MySQL before listening (fails fast with a helpful message), and on `SIGINT`/`SIGTERM` closes Socket.IO and the HTTP server, then disconnects Prisma, with a 10 s safety timeout. `/api/v1/health` (liveness) never touches the database; `/api/v1/ready` (readiness) does.
