import type { ComponentProps } from 'react';
import type { CampStatus, DisasterStatus, Severity } from '@repo/shared';
import { Badge } from '@repo/ui/components/badge';
import { humanise } from '@/utils/humanise';

type Variant = ComponentProps<typeof Badge>['variant'];

/** Colour means state: red needs someone, amber is serious, green is working, grey is over or off. */
const DISASTER: Record<DisasterStatus, Variant> = { ACTIVE: 'destructive', CLOSED: 'neutral' };
const CAMP: Record<CampStatus, Variant> = { ACTIVE: 'success', INACTIVE: 'neutral' };
const SEVERITY: Record<Severity, Variant> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  CRITICAL: 'destructive',
};

export function DisasterStatusBadge({ status }: { status: DisasterStatus }) {
  return <Badge variant={DISASTER[status]}>{humanise(status)}</Badge>;
}

export function CampStatusBadge({ status }: { status: CampStatus }) {
  return <Badge variant={CAMP[status]}>{humanise(status)}</Badge>;
}

export function SeverityBadge({ severity }: { severity: string | null }) {
  if (!severity) return <span className="text-muted-foreground">-</span>;
  return <Badge variant={SEVERITY[severity as Severity] ?? 'neutral'}>{humanise(severity)}</Badge>;
}
