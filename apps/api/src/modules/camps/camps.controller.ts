import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../errors';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import type { CampService } from './camps.service';
import {
  listCampsQuerySchema,
  type CreateCampInput,
  type UpdateCampInput,
  type UpdateOccupancyInput,
} from './camps.validators';

type WithId<Body = unknown> = Request<{ id: string }, unknown, Body>;

/** Thin HTTP layer: read the request, call the service, send the response. */
export function createCampController(service: CampService) {
  return {
    async list(req: Request, res: Response) {
      const { items, pagination } = await service.list(listCampsQuerySchema.parse(req.query));
      sendPaginated(res, items, pagination);
    },

    async get(req: WithId, res: Response) {
      sendSuccess(res, await service.get(req.params.id));
    },

    async create(req: Request<object, unknown, CreateCampInput>, res: Response) {
      sendSuccess(res, await service.create(req.body), 201);
    },

    async update(req: WithId<UpdateCampInput>, res: Response) {
      sendSuccess(res, await service.update(req.params.id, req.body));
    },

    async setOccupancy(req: WithId<UpdateOccupancyInput>, res: Response) {
      if (!req.auth) throw new UnauthorizedError();
      const camp = await service.setOccupancy(req.auth, req.params.id, req.body.currentOccupancy);
      sendSuccess(res, camp);
    },
  };
}
