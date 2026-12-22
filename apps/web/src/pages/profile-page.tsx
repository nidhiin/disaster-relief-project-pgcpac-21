import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { updateProfileSchema, type UpdateProfileInput } from '@repo/validation';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { FieldGroup } from '@repo/ui/components/field';
import { Spinner } from '@repo/ui/components/spinner';
import { TextField } from '@/components/form/form-fields';
import { PageHeader } from '@/components/page-header';
import { humanise } from '@/utils/humanise';
import { useAuth } from '@/contexts/auth-context';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { usersApi } from '@/services/users.service';
import { applyServerFieldErrors } from '@/utils/form-errors';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });

export function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, setUser } = useAuth();
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    values: { name: user?.name ?? '', email: user?.email ?? '' },
  });

  if (!user) return null;

  const submit = form.handleSubmit(async (values) => {
    try {
      setUser(await usersApi.updateMe(values));
      toast.success('Profile updated');
    } catch (error) {
      const { error: normalized, matched } = applyServerFieldErrors(form, error);
      if (!matched) toast.error('Could not update profile', { description: normalized.message });
    }
  });

  return (
    <>
      <PageHeader title="Profile" description="Manage your personal information." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <form onSubmit={submit} noValidate>
            <CardHeader>
              <CardTitle>Personal details</CardTitle>
              <CardDescription>Your name and email address.</CardDescription>
            </CardHeader>
            <CardContent className="py-6">
              <FieldGroup>
                <TextField control={form.control} name="name" label="Name" autoComplete="name" />
                <TextField
                  control={form.control}
                  name="email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                />
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => form.reset()}
                disabled={!form.formState.isDirty}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!form.formState.isDirty || form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? <Spinner /> : null}
                Save changes
              </Button>
            </CardFooter>
          </form>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Roles</dt>
                <dd>
                  {user.roles.map((role) => (
                    <Badge key={role} variant="info" className="mr-1">
                      {humanise(role)}
                    </Badge>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <Badge variant={user.isActive ? 'success' : 'neutral'}>
                    {user.isActive ? 'Active' : 'Disabled'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Member since</dt>
                <dd>{dateFormat.format(new Date(user.createdAt))}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
