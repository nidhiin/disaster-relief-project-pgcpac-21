import { Router, type Request, type Response } from 'express';
import {
  createCampSchema,
  idParamSchema,
  listCampsQuerySchema,
  ROLES,
  updateCampSchema,
  updateOccupancySchema,
  type CreateCampInput,
  type UpdateCampInput,
  type UpdateOccupancyInput,
} from '@repo/shared';
import { UnauthorizedError } from '../../errors';
import { authenticate, authorize, validate } from '../../middlewares';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import type { TokenService } from '../auth/token.service';
import type { CampService } from './camps.service';

type WithId<Body = unknown> = Request<{ id: string }, unknown, Body>;

/** /camps: anyone signed in can read. Admins write; a camp's manager can update its occupancy. */
export function createCampRouter(deps: { campService: CampService; tokens: TokenService }): Router {
  const service = deps.campService;
  const router = Router();
  const admin = authorize(ROLES.ADMIN);

  router.use(authenticate(deps.tokens));
  router.get('/', async (req, res) => {
    const { items, pagination } = await service.list(listCampsQuerySchema.parse(req.query));
    sendPaginated(res, items, pagination);
  });
  router.post(
    '/',
    admin,
    validate({ body: createCampSchema }),
    async (req: Request<object, unknown, CreateCampInput>, res: Response) => {
      sendSuccess(res, await service.create(req.body), 201);
    },
  );
  router.get('/:id', validate({ params: idParamSchema }), async (req: WithId, res: Response) => {
    sendSuccess(res, await service.get(req.params.id));
  });
  router.patch(
    '/:id',
    admin,
    validate({ params: idParamSchema, body: updateCampSchema }),
    async (req: WithId<UpdateCampInput>, res: Response) => {
      sendSuccess(res, await service.update(req.params.id, req.body));
    },
  );
  // The service checks that the caller is an admin or this camp's manager.
  router.patch(
    '/:id/occupancy',
    validate({ params: idParamSchema, body: updateOccupancySchema }),
    async (req: WithId<UpdateOccupancyInput>, res: Response) => {
      if (!req.auth) throw new UnauthorizedError();
      const camp = await service.setOccupancy(req.auth, req.params.id, req.body.currentOccupancy);
      sendSuccess(res, camp);
    },
  );
  return router;
}
