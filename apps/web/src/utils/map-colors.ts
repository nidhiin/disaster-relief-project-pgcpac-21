/** One colour code for every map: relief camps are green, affected areas are orange. */
export const MAP_COLORS = {
  camp: '#16a34a',
  area: '#ea580c',
} as const;

export type MapKind = keyof typeof MAP_COLORS;
