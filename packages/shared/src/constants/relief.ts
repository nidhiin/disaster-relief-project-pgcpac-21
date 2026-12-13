/** Values stored in the database for disasters, areas and camps. */
export const DISASTER_TYPES = [
  'FLOOD',
  'CYCLONE',
  'EARTHQUAKE',
  'LANDSLIDE',
  'FIRE',
  'DROUGHT',
  'OTHER',
] as const;
export type DisasterType = (typeof DISASTER_TYPES)[number];

export const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const DISASTER_STATUSES = ['ACTIVE', 'CLOSED'] as const;
export type DisasterStatus = (typeof DISASTER_STATUSES)[number];

export const CAMP_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type CampStatus = (typeof CAMP_STATUSES)[number];
