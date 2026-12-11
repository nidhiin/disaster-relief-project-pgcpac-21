import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../src/components/button';
import { Field, FieldError, FieldLabel } from '../src/components/field';
import { Input } from '../src/components/input';
import { DataPagination } from '../src/composites/data-pagination';
import { getPageTokens } from '../src/lib/pagination';
import { ErrorState } from '../src/composites/error-state';
import { LoadingState } from '../src/composites/loading-state';

describe('Button', () => {
  it('handles clicks and respects disabled', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Save
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Field', () => {
  it('associates the label and shows errors accessibly', () => {
    render(
      <Field data-invalid>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input id="email" aria-invalid />
        <FieldError errors={[{ message: 'Enter a valid email address' }]} />
      </Field>,
    );
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
  });
});

describe('getPageTokens', () => {
  it('collapses distant pages into ellipses', () => {
    expect(getPageTokens(5, 10)).toEqual([1, 'start-ellipsis', 4, 5, 6, 'end-ellipsis', 10]);
    expect(getPageTokens(1, 3)).toEqual([1, 2, 3]);
  });
});

describe('DataPagination', () => {
  it('marks the current page and navigates', async () => {
    const onPageChange = vi.fn();
    render(<DataPagination page={2} totalPages={5} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');

    await userEvent.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
    await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it('disables previous on the first page and renders nothing for one page', () => {
    const { rerender, container } = render(
      <DataPagination page={1} totalPages={3} onPageChange={() => undefined} />,
    );
    expect(screen.getByRole('button', { name: 'Go to previous page' })).toBeDisabled();
    rerender(<DataPagination page={1} totalPages={1} onPageChange={() => undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('LoadingState and ErrorState', () => {
  it('announces loading', () => {
    render(<LoadingState label="Loading users" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading users');
  });

  it('offers a retry action', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Network error" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Network error');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
