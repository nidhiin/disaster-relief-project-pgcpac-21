import { z } from 'zod';
import { emailSchema, nameSchema, passwordSchema } from './common';

export const loginSchema = z.object({
  email: emailSchema,
  // Do not apply strength rules on login: only check presence.
  password: z.string().min(1, { error: 'Password is required' }).max(128),
});

/**
 * Registration payload. `z.strictObject` rejects unknown keys, so a client
 * can never smuggle in `role: "ADMIN"`; the server always assigns CITIZEN.
 */
export const registerSchema = z.strictObject({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

/** Client-side form with password confirmation (not sent to the API). */
export const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    error: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterFormInput = z.infer<typeof registerFormSchema>;
