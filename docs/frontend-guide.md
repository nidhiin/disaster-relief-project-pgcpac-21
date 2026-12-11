# Frontend guide (`apps/web`)

React 19 + Vite + React Router + Tailwind CSS v4 + shadcn/ui.

## Folder map

| Folder           | Put here                                                      |
| ---------------- | ------------------------------------------------------------- |
| `src/pages`      | Generic, route-level pages (dashboard, profile…)              |
| `src/features/x` | Everything for one feature (pages, components, services)      |
| `src/components` | App-specific shared components (sidebar, header, form fields) |
| `src/layouts`    | Page shells (`PublicLayout`, `AppLayout`)                     |
| `src/routes`     | `router.tsx`, `guards.tsx`, `paths.ts`                        |
| `src/services`   | HTTP client, API modules, socket factory, token store         |
| `src/contexts`   | `AuthProvider`, `SocketProvider`                              |
| `src/hooks`      | Reusable hooks                                                |
| `src/config`     | Env validation, constants, navigation                         |

Import app files with the `@/` alias (`@/services/http`), shared code with `@repo/*`.

## Create a new page

1. Create `src/pages/reports-page.tsx`:

   ```tsx
   import { PageHeader } from '@/components/page-header';
   import { useDocumentTitle } from '@/hooks/use-document-title';

   export function ReportsPage() {
     useDocumentTitle('Reports');
     return <PageHeader title="Reports" description="Your reports." />;
   }
   ```

2. Add a path to `src/routes/paths.ts`: `reports: '/reports'`.
3. Register it in `src/routes/router.tsx` inside the `AppLayout` children (signed-in) or `PublicLayout` children (public):

   ```tsx
   { path: PATHS.reports, element: <ReportsPage /> },
   ```

   For large pages, lazy-load: `{ path: PATHS.reports, lazy: async () => ({ Component: (await import('@/pages/reports-page')).ReportsPage }) }`.

4. Add a sidebar entry in `src/config/navigation.ts` (optionally with `roles: [ROLES.ADMIN]`).

## Protected and role-based routes

```tsx
{ element: <ProtectedRoute />, children: [...] }                     // any signed-in user
{ element: <ProtectedRoute roles={[ROLES.ADMIN]} />, children: [...] } // admins only
{ element: <GuestRoute />, children: [...] }                          // only signed-out users
```

Guards improve UX only. **The API enforces permissions**; never rely on hiding UI.

## Calling the API

Add a function to a service module and use the shared types:

```ts
// src/services/reports.service.ts
import type { ApiSuccess } from '@repo/shared';
import { http } from './http';

export const reportsApi = {
  async get(id: string, signal?: AbortSignal) {
    const { data } = await http.get<ApiSuccess<ReportDto>>(`/reports/${id}`, { signal });
    return data.data;
  },
};
```

In a component, `useAsync` gives you loading, error and reload:

```tsx
const { data, error, isLoading, reload } = useAsync((signal) => reportsApi.get(id, signal), [id]);
if (error) return <ErrorState message={error.message} onRetry={reload} />;
if (isLoading) return <LoadingState />;
```

Keep list state (page, filters, search) in the URL so it survives reloads, can be shared, and works with Back:

```tsx
const [query, setQuery] = useQueryParams({ page: '1', search: '' });
const page = parsePage(query.page);
setQuery({ search: 'ada', page: '1' }, { replace: true }); // typing: replace history
setQuery({ page: '2' }); // paging: new history entry
```

The `http` client automatically adds the access token, sends the CSRF header and cookies, and refreshes an expired token once (shared by concurrent requests and across tabs). Use `getErrorMessage(error)` to show friendly errors.

## Forms

Use react-hook-form with a schema from `@repo/validation` and the field components in `src/components/form/form-fields.tsx`:

```tsx
const form = useForm<UpdateProfileInput>({
  resolver: zodResolver(updateProfileSchema),
  defaultValues,
});
<form onSubmit={form.handleSubmit(save)} noValidate>
  <FieldGroup>
    <TextField control={form.control} name="name" label="Name" />
    <SelectField control={form.control} name="category" label="Category" options={OPTIONS} />
  </FieldGroup>
</form>;
```

Each field wires the label, `aria-invalid`, description and error message. When the API rejects a submission with field `details` (validation errors, or a 409 such as "email already in use"), `applyServerFieldErrors(form, error)` from `src/utils/form-errors.ts` puts each message under its input. See `features/auth/components/register-form.tsx` for an example.

## UI components (shadcn/ui)

All 60 shadcn/ui components live in `packages/ui/src/components`:

```tsx
import { Button } from '@repo/ui/components/button';
import { Card, CardHeader, CardTitle } from '@repo/ui/components/card';
import { DataPagination } from '@repo/ui/composites/data-pagination';
```

Add or update a component with the shadcn CLI:

```bash
npm run ui:add -w @repo/ui -- <component>
```

Styling uses Tailwind utility classes and theme tokens (`bg-primary`, `text-muted-foreground`). Change colours and radius in `packages/ui/src/styles/globals.css`. Dark mode is handled by a small `ThemeProvider` (`src/contexts/theme-provider.tsx`, from the shadcn Vite template) and `ThemeToggle`; the choice is stored in `localStorage` (`theme`) and applied before first paint by an inline script in `index.html`. Press <kbd>D</kbd> to toggle it.

## Environment variables

Only `VITE_*` variables reach the browser, and everything in the bundle is **public**. They are validated in `src/config/env.ts`; an invalid value shows a setup screen instead of a broken app. Add new ones to the schema, `.env.example` and `turbo.json` (`build.env` already includes `VITE_*`).

## Real-time

`SocketProvider` opens one authenticated connection after login. Use it anywhere:

```tsx
const { socket, status } = useSocket();
useEffect(() => {
  if (!socket) return;
  const handler = (n: NotificationPayload) => {
    /* … */
  };
  socket.on('notification:new', handler);
  return () => {
    socket.off('notification:new', handler);
  };
}, [socket]);
```

Event names and payloads are typed by `@repo/shared` (`sockets/events.ts`).

## Accessibility checklist

- Every page sets a title (`useDocumentTitle`).
- Use real `<button>`/`<a>` elements; shadcn/ui (Radix) handles focus and ARIA.
- Inputs always have labels (the form fields do this for you).
- Loading uses `role="status"`; errors use `role="alert"`.
