import { Router } from 'express';
import { ROLES } from '@repo/shared';
import { authenticate, authorize, validate } from '../../middlewares';
import type { TokenService } from '../auth/token.service';
import { createUserController } from './users.controller';
import type { UserService } from './users.service';
import { idParamSchema, setRolesSchema, updateProfileSchema } from './users.validators';

export function createUserRouter(deps: { userService: UserService; tokens: TokenService }): Router {
  const router = Router();
  const controller = createUserController(deps.userService);

  router.use(authenticate(deps.tokens));

  router.get('/me', controller.getMe);
  router.patch('/me', validate({ body: updateProfileSchema }), controller.updateMe);
  router.get('/', authorize(ROLES.ADMIN), controller.list);

  router.put(
    '/:id/roles',
    authorize(ROLES.ADMIN),
    validate({ params: idParamSchema, body: setRolesSchema }),
    controller.setRoles,
  );

  return router;
}
