import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { parsePage, useQueryParams } from '@/hooks/use-query-params';

function setup(initialUrl: string) {
  let router!: ReturnType<typeof createMemoryRouter>;
  const wrapper = ({ children }: { children: ReactNode }) => {
    router ??= createMemoryRouter([{ path: '/', element: children }], {
      initialEntries: [initialUrl],
    });
    return <RouterProvider router={router} />;
  };
  const hook = renderHook(() => useQueryParams({ page: '1', search: '' }), { wrapper });
  return { hook, router: () => router };
}

describe('useQueryParams', () => {
  it('reads values from the URL with defaults', () => {
    const { hook } = setup('/?page=3');
    expect(hook.result.current[0]).toEqual({ page: '3', search: '' });
  });

  it('writes changes to the URL and drops default values', () => {
    const { hook, router } = setup('/?page=3');
    act(() => {
      hook.result.current[1]({ search: 'ada', page: '1' });
    });
    expect(router().state.location.search).toBe('?search=ada');
    expect(hook.result.current[0]).toEqual({ page: '1', search: 'ada' });
  });
});

describe('parsePage', () => {
  it.each([
    ['2', 2],
    ['0', 1],
    ['-4', 1],
    ['abc', 1],
    ['', 1],
  ])('parses %j as %i', (input, expected) => {
    expect(parsePage(input)).toBe(expected);
  });
});
