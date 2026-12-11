import { isRouteErrorResponse, useRouteError } from 'react-router';
import { NotFoundPage } from '@/pages/not-found-page';
import { ErrorFallback } from './error-boundary';

/** `errorElement` for the router: handles 404s and errors thrown while loading routes. */
export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  return <ErrorFallback error={error} />;
}
