import { z } from 'zod';
import { paginationSchema } from './common';

/** Query for GET /examples (demo only). */
export const listExamplesQuerySchema = paginationSchema.extend({
  category: z.enum(['alpha', 'beta', 'gamma']).optional(),
});

/** Generic contact-style form used by the reusable form example page. */
export const exampleFormSchema = z.object({
  subject: z.string().trim().min(3, { error: 'Subject must be at least 3 characters' }).max(120),
  category: z.enum(['general', 'feedback', 'other'], { error: 'Choose a category' }),
  priority: z.enum(['low', 'medium', 'high']),
  message: z.string().trim().min(10, { error: 'Message must be at least 10 characters' }).max(2000),
  subscribe: z.boolean(),
});

export type ListExamplesQuery = z.output<typeof listExamplesQuerySchema>;
export type ExampleFormInput = z.infer<typeof exampleFormSchema>;
