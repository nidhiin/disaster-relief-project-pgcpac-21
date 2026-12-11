/** FICTIONAL sample data for the demo pages. */

export const monthlyMetrics = [
  { month: 'Jan', alpha: 186, beta: 80 },
  { month: 'Feb', alpha: 305, beta: 200 },
  { month: 'Mar', alpha: 237, beta: 120 },
  { month: 'Apr', alpha: 173, beta: 190 },
  { month: 'May', alpha: 209, beta: 130 },
  { month: 'Jun', alpha: 214, beta: 140 },
  { month: 'Jul', alpha: 260, beta: 175 },
  { month: 'Aug', alpha: 290, beta: 210 },
];

export const categoryShare = [
  { category: 'alpha', value: 42 },
  { category: 'beta', value: 31 },
  { category: 'gamma', value: 27 },
];

export interface SampleLocation {
  id: string;
  name: string;
  description: string;
  position: [number, number];
}

/** Well-known public landmarks used purely as map pins. */
export const sampleLocations: SampleLocation[] = [
  {
    id: 'l1',
    name: 'Sample Location A',
    description: 'A fictional point of interest.',
    position: [51.5007, -0.1246],
  },
  {
    id: 'l2',
    name: 'Sample Location B',
    description: 'Another fictional point of interest.',
    position: [48.8584, 2.2945],
  },
  {
    id: 'l3',
    name: 'Sample Location C',
    description: 'A third fictional point of interest.',
    position: [52.5163, 13.3777],
  },
  {
    id: 'l4',
    name: 'Sample Location D',
    description: 'A fourth fictional point of interest.',
    position: [41.8902, 12.4922],
  },
];
