// Schemas live in @repo/validation so the web app uses exactly the same rules.
export {
  createCampSchema,
  idParamSchema,
  listCampsQuerySchema,
  updateCampSchema,
  updateOccupancySchema,
} from '@repo/validation';
export type {
  CreateCampInput,
  ListCampsQuery,
  UpdateCampInput,
  UpdateOccupancyInput,
} from '@repo/validation';
