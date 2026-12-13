import { Router } from 'express';
import { ROLES } from '@repo/shared';
import { authenticate, authorize, validate } from '../../middlewares';
import type { TokenService } from '../auth/token.service';
import { createCampController } from './camps.controller';
import type { CampService } from './camps.service';
import {
  createCampSchema,
  idParamSchema,
  updateCampSchema,
  updateOccupancySchema,
} from './camps.validators';

/** /camps: anyone signed in can read. Admins write; a camp's manager can update its occupancy. */
export function createCampRouter(deps: { campService: CampService; tokens: TokenService }): Router {
  const router = Router();
  const controller = createCampController(deps.campService);
  const admin = authorize(ROLES.ADMIN);

  router.use(authenticate(deps.tokens));
  router.get('/', controller.list);
  router.post('/', admin, validate({ body: createCampSchema }), controller.create);
  router.get('/:id', validate({ params: idParamSchema }), controller.get);
  router.patch(
    '/:id',
    admin,
    validate({ params: idParamSchema, body: updateCampSchema }),
    controller.update,
  );
  // The service checks that the caller is an admin or this camp's manager.
  router.patch(
    '/:id/occupancy',
    validate({ params: idParamSchema, body: updateOccupancySchema }),
    controller.setOccupancy,
  );
  return router;
}
