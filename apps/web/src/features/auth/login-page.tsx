import { Link } from 'react-router';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { useAuth } from '@/contexts/auth-context';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';
import { LoginForm } from './components/login-form';

export function LoginPage() {
  useDocumentTitle('Log in');
  const { login } = useAuth();

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Log in</CardTitle>
          <CardDescription>Enter your email and password to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm
            // On success GuestRoute redirects to the page the user wanted.
            onSubmit={login}
          />
        </CardContent>
        <CardFooter className="text-sm text-muted-foreground">
          No account yet?&nbsp;
          <Link to={PATHS.register} className="text-primary underline-offset-4 hover:underline">
            Sign up
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
