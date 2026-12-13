import type { ParamsDictionary } from 'express-serve-static-core';
import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../errors';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import type { UserService } from './users.service';
import {
  listUsersQuerySchema,
  type SetRolesInput,
  type UpdateProfileInput,
} from './users.validators';

function requireUserId(req: Request): string {
  if (!req.auth) throw new UnauthorizedError();
  return req.auth.userId;
}

/** Thin HTTP layer: read the request, call the service, send the response. */
export function createUserController(userService: UserService) {
  return {
    async getMe(req: Request, res: Response) {
      sendSuccess(res, await userService.getProfile(requireUserId(req)));
    },

    async updateMe(req: Request<ParamsDictionary, unknown, UpdateProfileInput>, res: Response) {
      sendSuccess(res, await userService.updateProfile(requireUserId(req), req.body));
    },

    async setRoles(req: Request<{ id: string }, unknown, SetRolesInput>, res: Response) {
      const user = await userService.setRoles(requireUserId(req), req.params.id, req.body.roles);
      sendSuccess(res, user);
    },

    async list(req: Request, res: Response) {
      // Query strings are parsed here (typed + coerced); invalid input → 400 via the error handler.
      const query = listUsersQuerySchema.parse(req.query);
      const { items, pagination } = await userService.listUsers(query);
      sendPaginated(res, items, pagination);
    },
  };
}
