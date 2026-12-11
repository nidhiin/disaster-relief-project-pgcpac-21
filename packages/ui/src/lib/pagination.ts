export type PageToken = number | 'start-ellipsis' | 'end-ellipsis';

/** Builds e.g. [1, 'start-ellipsis', 4, 5, 6, 'end-ellipsis', 10]. */
export function getPageTokens(page: number, totalPages: number, siblings = 1): PageToken[] {
  const start = Math.max(2, page - siblings);
  const end = Math.min(totalPages - 1, page + siblings);
  const tokens: PageToken[] = [1];
  if (start > 2) tokens.push('start-ellipsis');
  for (let p = start; p <= end; p++) tokens.push(p);
  if (end < totalPages - 1) tokens.push('end-ellipsis');
  if (totalPages > 1) tokens.push(totalPages);
  return tokens;
}
