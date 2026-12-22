import { Button } from '@repo/ui/components/button';
import { ToggleGroup, ToggleGroupItem } from '@repo/ui/components/toggle-group';
import { humanise } from '@/utils/humanise';

const PILL =
  'h-7 rounded-full! px-3 text-muted-foreground hover:bg-muted hover:text-foreground data-[state=on]:bg-primary-muted data-[state=on]:text-primary-muted-foreground';

/** A list's status filter as quiet pills (radios underneath). An empty value means "All". */
export function StatusPills({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      aria-label={label}
      value={value || 'all'}
      onValueChange={(next) => {
        if (next) onChange(next === 'all' ? '' : next);
      }}
      className="flex-wrap gap-1"
    >
      {['all', ...values].map((v) => (
        <ToggleGroupItem key={v} value={v} className={PILL}>
          {humanise(v)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** "3 camps match · Clear filters", shown while a list is narrowed. */
export function FilteredSummary({
  count,
  nouns,
  onClear,
}: {
  count: number;
  nouns: readonly [one: string, other: string];
  onClear: () => void;
}) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="tabular-nums">
        {count === 1 ? `1 ${nouns[0]} matches` : `${count} ${nouns[1]} match`}
      </span>
      <Button variant="link" size="sm" onClick={onClear} className="h-auto p-0">
        Clear filters
      </Button>
    </p>
  );
}
