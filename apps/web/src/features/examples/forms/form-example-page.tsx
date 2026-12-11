import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { exampleFormSchema, type ExampleFormInput } from '@repo/validation';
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
import {
  CheckboxField,
  SelectField,
  TextareaField,
  TextField,
} from '@/components/form/form-fields';
import { PageHeader } from '@/components/page-header';
import { useDocumentTitle } from '@/hooks/use-document-title';

const CATEGORY_OPTIONS = [
  { value: 'general', label: 'General' },
  { value: 'feedback', label: 'Feedback' },
  { value: 'other', label: 'Other' },
] as const;

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
] as const;

const DEFAULTS: ExampleFormInput = {
  subject: '',
  category: 'general',
  priority: 'medium',
  message: '',
  subscribe: false,
};

/** DEMO: the reusable form fields + a shared Zod schema. Nothing is sent to the server. */
export function FormExamplePage() {
  useDocumentTitle('Forms example');
  const [submitted, setSubmitted] = useState<ExampleFormInput | null>(null);
  const form = useForm<ExampleFormInput>({
    resolver: zodResolver(exampleFormSchema),
    defaultValues: DEFAULTS,
  });

  const submit = form.handleSubmit(async (values) => {
    await new Promise((resolve) => setTimeout(resolve, 400)); // simulate a request
    setSubmitted(values);
    toast.success('Form submitted', { description: 'Values validated with @repo/validation.' });
    form.reset(DEFAULTS);
  });

  return (
    <>
      <PageHeader
        title="Forms"
        description="react-hook-form + Zod schemas from @repo/validation + reusable shadcn field components."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <form onSubmit={submit} noValidate>
            <CardHeader>
              <CardTitle>Send a message</CardTitle>
              <CardDescription>Try submitting empty fields to see validation.</CardDescription>
            </CardHeader>
            <CardContent className="py-6">
              <FieldGroup>
                <TextField
                  control={form.control}
                  name="subject"
                  label="Subject"
                  placeholder="A short summary"
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    control={form.control}
                    name="category"
                    label="Category"
                    options={CATEGORY_OPTIONS}
                  />
                  <SelectField
                    control={form.control}
                    name="priority"
                    label="Priority"
                    options={PRIORITY_OPTIONS}
                  />
                </div>
                <TextareaField
                  control={form.control}
                  name="message"
                  label="Message"
                  rows={5}
                  description="10 to 2000 characters."
                />
                <CheckboxField
                  control={form.control}
                  name="subscribe"
                  label="Keep me updated"
                  description="A sample boolean field."
                />
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => form.reset(DEFAULTS)}>
                Reset
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Submit
              </Button>
            </CardFooter>
          </form>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Last submission</CardTitle>
            <CardDescription>The parsed, typed values.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="overflow-auto rounded-md bg-muted p-4 text-xs">
              {submitted ? JSON.stringify(submitted, null, 2) : 'Nothing submitted yet.'}
            </pre>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
