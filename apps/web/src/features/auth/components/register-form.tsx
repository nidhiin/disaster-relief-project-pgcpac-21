import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PASSWORD_RULES } from '@repo/shared';
import { registerFormSchema, type RegisterFormInput, type RegisterInput } from '@repo/validation';
import { Alert, AlertDescription } from '@repo/ui/components/alert';
import { Button } from '@repo/ui/components/button';
import { FieldGroup } from '@repo/ui/components/field';
import { Spinner } from '@repo/ui/components/spinner';
import { TextField } from '@/components/form/form-fields';
import { applyServerFieldErrors } from '@/utils/form-errors';

export interface RegisterFormProps {
  onSubmit: (values: RegisterInput) => Promise<unknown>;
}

export function RegisterForm({ onSubmit }: RegisterFormProps) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const submit = form.handleSubmit(async ({ confirmPassword: _confirm, ...values }) => {
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      // Show server-side field errors (e.g. "email already exists") under the inputs.
      const { error: normalized, matched } = applyServerFieldErrors(form, err);
      if (!matched) setError(normalized.message);
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <TextField control={form.control} name="name" label="Name" autoComplete="name" />
        <TextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <TextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          description={`At least ${PASSWORD_RULES.MIN_LENGTH} characters with upper- and lowercase letters and a number.`}
        />
        <TextField
          control={form.control}
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          Create account
        </Button>
      </FieldGroup>
    </form>
  );
}
