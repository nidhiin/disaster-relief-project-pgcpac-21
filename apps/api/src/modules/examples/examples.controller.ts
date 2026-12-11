import type { Request, Response } from 'express';
import { sendPaginated } from '../../utils/api-response';
import type { ExampleService } from './examples.service';
import { listExamplesQuerySchema } from './examples.validators';

export function createExampleController(exampleService: ExampleService) {
  return {
    list(req: Request, res: Response) {
      const { items, pagination } = exampleService.list(listExamplesQuerySchema.parse(req.query));
      sendPaginated(res, items, pagination);
    },
  };
}
