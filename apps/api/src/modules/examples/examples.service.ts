import { buildPaginationMeta, toSkipTake, type ExampleItemDto, type Paginated } from '@repo/shared';
import { EXAMPLE_ITEMS } from './examples.data';
import type { ListExamplesQuery } from './examples.validators';

export interface ExampleService {
  list(query: ListExamplesQuery): Paginated<ExampleItemDto>;
}

/** Demo service backed by in-memory data (the "repository" is the static array). */
export function createExampleService(
  items: readonly ExampleItemDto[] = EXAMPLE_ITEMS,
): ExampleService {
  return {
    list({ page, pageSize, category }) {
      const filtered = category ? items.filter((item) => item.category === category) : [...items];
      const { skip, take } = toSkipTake(page, pageSize);
      return {
        items: filtered.slice(skip, skip + take),
        pagination: buildPaginationMeta(page, pageSize, filtered.length),
      };
    },
  };
}
