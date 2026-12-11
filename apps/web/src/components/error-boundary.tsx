import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@repo/ui/components/button';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render errors anywhere below it so one broken widget cannot blank the app. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Hook your error-reporting service in here.
    console.error('Uncaught render error', error, info.componentStack);
  }

  reset = () => this.setState({ error: null });

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(error, this.reset);
    return <ErrorFallback error={error} onReset={this.reset} />;
  }
}

export function ErrorFallback({ error, onReset }: { error: unknown; onReset?: () => void }) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[50svh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">
        An unexpected error occurred. You can try again or reload the page.
      </p>
      {import.meta.env.DEV ? (
        <pre className="w-full overflow-auto rounded-md bg-muted p-3 text-left text-xs">
          {message}
        </pre>
      ) : null}
      <div className="flex gap-2">
        {onReset ? <Button onClick={onReset}>Try again</Button> : null}
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    </div>
  );
}
