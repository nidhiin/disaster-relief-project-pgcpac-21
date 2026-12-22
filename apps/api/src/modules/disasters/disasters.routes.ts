import { Router, type Request, type Response } from 'express';
import {
  createAreaSchema,
  createDisasterSchema,
  idParamSchema,
  listDisastersQuerySchema,
  ROLES,
  updateAreaSchema,
  updateDisasterSchema,
  type CreateAreaInput,
  type CreateDisasterInput,
  type UpdateAreaInput,
  type UpdateDisasterInput,
} from '@repo/shared';
import { UnauthorizedError } from '../../errors';
import { authenticate, authorize, validate } from '../../middlewares';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import type { TokenService } from '../auth/token.service';
import type { DisasterService } from './disasters.service';

type WithId<Body = unknown> = Request<{ id: string }, unknown, Body>;

interface Deps {
  disasterService: DisasterService;
  tokens: TokenService;
}

/** /disasters: anyone signed in can read, only admins can write. */
export function createDisasterRouter({ disasterService: service, tokens }: Deps): Router {
  const router = Router();
  const admin = authorize(ROLES.ADMIN);

  router.use(authenticate(tokens));
  router.get('/', async (req, res) => {
    const { items, pagination } = await service.list(listDisastersQuerySchema.parse(req.query));
    sendPaginated(res, items, pagination);
  });
  router.post(
    '/',
    admin,
    validate({ body: createDisasterSchema }),
    async (req: Request<object, unknown, CreateDisasterInput>, res: Response) => {
      if (!req.auth) throw new UnauthorizedError();
      sendSuccess(res, await service.create(req.auth.userId, req.body), 201);
    },
  );
  router.get('/:id', validate({ params: idParamSchema }), async (req: WithId, res: Response) => {
    sendSuccess(res, await service.get(req.params.id));
  });
  router.patch(
    '/:id',
    admin,
    validate({ params: idParamSchema, body: updateDisasterSchema }),
    async (req: WithId<UpdateDisasterInput>, res: Response) => {
      sendSuccess(res, await service.update(req.params.id, req.body));
    },
  );
  router.get(
    '/:id/areas',
    validate({ params: idParamSchema }),
    async (req: WithId, res: Response) => {
      sendSuccess(res, await service.listAreas(req.params.id));
    },
  );
  router.post(
    '/:id/areas',
    admin,
    validate({ params: idParamSchema, body: createAreaSchema }),
    async (req: WithId<CreateAreaInput>, res: Response) => {
      sendSuccess(res, await service.createArea(req.params.id, req.body), 201);
    },
  );
  return router;
}

/** /affected-areas: update one area (create and list live under /disasters/:id/areas). */
export function createAreaRouter({ disasterService: service, tokens }: Deps): Router {
  const router = Router();

  router.use(authenticate(tokens));
  router.patch(
    '/:id',
    authorize(ROLES.ADMIN),
    validate({ params: idParamSchema, body: updateAreaSchema }),
    async (req: WithId<UpdateAreaInput>, res: Response) => {
      sendSuccess(res, await service.updateArea(req.params.id, req.body));
    },
  );
  return router;
}
