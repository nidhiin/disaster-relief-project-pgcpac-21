import { cn } from '@repo/ui/lib/utils';

/** How full a camp is: green with room, amber from 80%, red when full. The numbers sit beside it. */
export function OccupancyBar({ used, capacity }: { used: number; capacity: number }) {
  const share = capacity > 0 ? Math.min(used / capacity, 1) : 0;
  return (
    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div
        className={cn(
          'h-full rounded-full',
          share >= 1 ? 'bg-destructive' : share >= 0.8 ? 'bg-warning' : 'bg-success',
        )}
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}
