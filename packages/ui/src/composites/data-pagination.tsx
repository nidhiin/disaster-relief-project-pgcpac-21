import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@repo/ui/components/pagination';
import { getPageTokens } from '@repo/ui/lib/pagination';

export interface DataPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** How many page buttons to show around the current page. */
  siblings?: number;
  disabled?: boolean;
  className?: string;
}

/**
 * Controlled pagination for API data (button-based, no URLs). Pairs with the
 * `PaginationMeta` returned by the API.
 */
export function DataPagination({
  page,
  totalPages,
  onPageChange,
  siblings = 1,
  disabled = false,
  className,
}: DataPaginationProps) {
  if (totalPages <= 1) return null;
  const go = (target: number) => {
    if (target >= 1 && target <= totalPages && target !== page) onPageChange(target);
  };

  return (
    <Pagination className={className}>
      <PaginationContent>
        <PaginationItem>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => go(page - 1)}
            disabled={disabled || page <= 1}
            aria-label="Go to previous page"
          >
            <ChevronLeftIcon />
            <span className="hidden sm:inline">Previous</span>
          </Button>
        </PaginationItem>
        {getPageTokens(page, totalPages, siblings).map((token) =>
          typeof token === 'number' ? (
            <PaginationItem key={token}>
              <Button
                variant={token === page ? 'outline' : 'ghost'}
                size="icon"
                onClick={() => go(token)}
                disabled={disabled}
                aria-label={`Page ${token}`}
                aria-current={token === page ? 'page' : undefined}
              >
                {token}
              </Button>
            </PaginationItem>
          ) : (
            <PaginationItem key={token}>
              <PaginationEllipsis />
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => go(page + 1)}
            disabled={disabled || page >= totalPages}
            aria-label="Go to next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRightIcon />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
