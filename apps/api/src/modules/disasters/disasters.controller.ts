import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../errors';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import type { DisasterService } from './disasters.service';
import {
  listDisastersQuerySchema,
  type CreateAreaInput,
  type CreateDisasterInput,
  type UpdateAreaInput,
  type UpdateDisasterInput,
} from './disasters.validators';

type WithId<Body = unknown> = Request<{ id: string }, unknown, Body>;

/** Thin HTTP layer: read the request, call the service, send the response. */
export function createDisasterController(service: DisasterService) {
  return {
    async list(req: Request, res: Response) {
      const { items, pagination } = await service.list(listDisastersQuerySchema.parse(req.query));
      sendPaginated(res, items, pagination);
    },

    async get(req: WithId, res: Response) {
      sendSuccess(res, await service.get(req.params.id));
    },

    async create(req: Request<object, unknown, CreateDisasterInput>, res: Response) {
      if (!req.auth) throw new UnauthorizedError();
      sendSuccess(res, await service.create(req.auth.userId, req.body), 201);
    },

    async update(req: WithId<UpdateDisasterInput>, res: Response) {
      sendSuccess(res, await service.update(req.params.id, req.body));
    },

    async listAreas(req: WithId, res: Response) {
      sendSuccess(res, await service.listAreas(req.params.id));
    },

    async createArea(req: WithId<CreateAreaInput>, res: Response) {
      sendSuccess(res, await service.createArea(req.params.id, req.body), 201);
    },

    async updateArea(req: WithId<UpdateAreaInput>, res: Response) {
      sendSuccess(res, await service.updateArea(req.params.id, req.body));
    },
  };
}
