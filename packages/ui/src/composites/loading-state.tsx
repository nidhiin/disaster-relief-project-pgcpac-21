import { cn } from '@repo/ui/lib/utils';
import { Spinner } from '@repo/ui/components/spinner';

export interface LoadingStateProps {
  label?: string;
  className?: string;
  /** Fill the whole viewport (e.g. while the session is restored). */
  fullScreen?: boolean;
}

/** Accessible loading indicator (announced by screen readers via role="status"). */
export function LoadingState({
  label = 'Loading…',
  className,
  fullScreen = false,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground',
        fullScreen && 'min-h-svh',
        className,
      )}
    >
      <Spinner className="size-5" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
