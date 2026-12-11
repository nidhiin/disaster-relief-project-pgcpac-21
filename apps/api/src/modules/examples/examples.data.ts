import type { ExampleItemDto } from '@repo/shared';

const CATEGORIES = ['alpha', 'beta', 'gamma'] as const;
const WORDS = ['Sample', 'Demo', 'Placeholder', 'Example', 'Generic', 'Mock'] as const;

/**
 * 42 fictional, deterministic items. The examples module needs no database
 * table, so it can be deleted without a migration.
 */
export const EXAMPLE_ITEMS: readonly ExampleItemDto[] = Array.from({ length: 42 }, (_, index) => {
  const n = index + 1;
  return {
    id: `example-${String(n).padStart(3, '0')}`,
    title: `${WORDS[index % WORDS.length]} item ${n}`,
    category: CATEGORIES[index % CATEGORIES.length] ?? 'alpha',
    value: ((n * 37) % 100) + 1,
    createdAt: new Date(Date.UTC(2025, 0, 1) + index * 86_400_000).toISOString(),
  };
});
