import { Router, type Request, type Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import {
  idParamSchema,
  listUsersQuerySchema,
  ROLES,
  setRolesSchema,
  updateProfileSchema,
  type SetRolesInput,
  type UpdateProfileInput,
} from '@repo/shared';
import { UnauthorizedError } from '../../errors';
import { authenticate, authorize, validate } from '../../middlewares';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import type { TokenService } from '../auth/token.service';
import type { UserService } from './users.service';

function requireUserId(req: Request): string {
  if (!req.auth) throw new UnauthorizedError();
  return req.auth.userId;
}

export function createUserRouter(deps: { userService: UserService; tokens: TokenService }): Router {
  const { userService } = deps;
  const router = Router();

  router.use(authenticate(deps.tokens));

  router.get('/me', async (req, res) => {
    sendSuccess(res, await userService.getProfile(requireUserId(req)));
  });
  router.patch(
    '/me',
    validate({ body: updateProfileSchema }),
    async (req: Request<ParamsDictionary, unknown, UpdateProfileInput>, res: Response) => {
      sendSuccess(res, await userService.updateProfile(requireUserId(req), req.body));
    },
  );
  router.get('/', authorize(ROLES.ADMIN), async (req, res) => {
    // Query strings are parsed here (typed + coerced); invalid input → 400 via the error handler.
    const query = listUsersQuerySchema.parse(req.query);
    const { items, pagination } = await userService.listUsers(query);
    sendPaginated(res, items, pagination);
  });
  router.put(
    '/:id/roles',
    authorize(ROLES.ADMIN),
    validate({ params: idParamSchema, body: setRolesSchema }),
    async (req: Request<{ id: string }, unknown, SetRolesInput>, res: Response) => {
      const user = await userService.setRoles(requireUserId(req), req.params.id, req.body.roles);
      sendSuccess(res, user);
    },
  );

  return router;
}
