// Schemas live in @repo/validation so the web app uses exactly the same rules.
export {
  createAreaSchema,
  createDisasterSchema,
  idParamSchema,
  listDisastersQuerySchema,
  updateAreaSchema,
  updateDisasterSchema,
} from '@repo/validation';
export type {
  CreateAreaInput,
  CreateDisasterInput,
  ListDisastersQuery,
  UpdateAreaInput,
  UpdateDisasterInput,
} from '@repo/validation';
