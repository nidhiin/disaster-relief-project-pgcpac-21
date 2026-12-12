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
import { RegisterForm } from './components/register-form';

export function RegisterPage() {
  useDocumentTitle('Sign up');
  const { register } = useAuth();

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Create an account</CardTitle>
          <CardDescription>It only takes a minute.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm
            // On success GuestRoute redirects to the dashboard.
            onSubmit={register}
          />
        </CardContent>
        <CardFooter className="text-sm text-muted-foreground">
          Already registered?&nbsp;
          <Link to={PATHS.login} className="text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
