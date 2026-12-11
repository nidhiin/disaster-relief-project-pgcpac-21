import { Router } from 'express';
import { authenticate } from '../../middlewares';
import type { TokenService } from '../auth/token.service';
import { createExampleController } from './examples.controller';
import type { ExampleService } from './examples.service';

/** DEMO MODULE: delete `modules/examples` and its line in routes/index.ts to remove it. */
export function createExampleRouter(deps: {
  exampleService: ExampleService;
  tokens: TokenService;
}): Router {
  const router = Router();
  const controller = createExampleController(deps.exampleService);
  router.get('/', authenticate(deps.tokens), controller.list);
  return router;
}
