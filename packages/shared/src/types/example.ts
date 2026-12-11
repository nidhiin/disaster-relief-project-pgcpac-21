/** Fictional demo item returned by GET /api/v1/examples. Safe to delete with the examples module. */
export interface ExampleItemDto {
  id: string;
  title: string;
  category: 'alpha' | 'beta' | 'gamma';
  value: number;
  createdAt: string;
}

export interface HealthDto {
  status: 'ok';
  uptime: number;
  timestamp: string;
}

export interface ReadinessDto {
  status: 'ready' | 'not_ready';
  checks: Record<string, 'up' | 'down'>;
}
