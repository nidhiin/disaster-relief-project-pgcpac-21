import { Router } from 'express';
import { ROLES } from '@repo/shared';
import { authenticate, authorize, validate } from '../../middlewares';
import type { TokenService } from '../auth/token.service';
import { createDisasterController } from './disasters.controller';
import type { DisasterService } from './disasters.service';
import {
  createAreaSchema,
  createDisasterSchema,
  idParamSchema,
  updateAreaSchema,
  updateDisasterSchema,
} from './disasters.validators';

interface Deps {
  disasterService: DisasterService;
  tokens: TokenService;
}

/** /disasters: anyone signed in can read, only admins can write. */
export function createDisasterRouter({ disasterService, tokens }: Deps): Router {
  const router = Router();
  const controller = createDisasterController(disasterService);
  const admin = authorize(ROLES.ADMIN);

  router.use(authenticate(tokens));
  router.get('/', controller.list);
  router.post('/', admin, validate({ body: createDisasterSchema }), controller.create);
  router.get('/:id', validate({ params: idParamSchema }), controller.get);
  router.patch(
    '/:id',
    admin,
    validate({ params: idParamSchema, body: updateDisasterSchema }),
    controller.update,
  );
  router.get('/:id/areas', validate({ params: idParamSchema }), controller.listAreas);
  router.post(
    '/:id/areas',
    admin,
    validate({ params: idParamSchema, body: createAreaSchema }),
    controller.createArea,
  );
  return router;
}

/** /affected-areas: update one area (create and list live under /disasters/:id/areas). */
export function createAreaRouter({ disasterService, tokens }: Deps): Router {
  const router = Router();
  const controller = createDisasterController(disasterService);

  router.use(authenticate(tokens));
  router.patch(
    '/:id',
    authorize(ROLES.ADMIN),
    validate({ params: idParamSchema, body: updateAreaSchema }),
    controller.updateArea,
  );
  return router;
}
