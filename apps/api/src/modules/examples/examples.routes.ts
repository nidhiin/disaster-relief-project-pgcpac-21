import { Router } from 'express';
import { listExamplesQuerySchema } from '@repo/shared';
import { sendPaginated } from '../../utils/api-response';
import type { ExampleService } from './examples.service';

/** DEMO MODULE: delete `modules/examples` and its line in routes/index.ts to remove it. */
export function createExampleRouter(deps: { exampleService: ExampleService }): Router {
  const router = Router();
  router.get('/', (req, res) => {
    const { items, pagination } = deps.exampleService.list(
      listExamplesQuerySchema.parse(req.query),
    );
    sendPaginated(res, items, pagination);
  });
  return router;
}
