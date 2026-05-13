import { z } from 'zod';

export const listEmployersQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const ROLES = ['employee', 'manager', 'admin'] as const;

// Discriminated union: either profile fields OR password change fields
// (or a mix of profile + complete password change).
export const updateEmployerSchema = z
  .object({
    email:       z.string().email().optional(),
    username:    z.string().min(2).optional(),
    phoneNumber: z.string().min(3).optional(),
    role:        z.enum(ROLES).optional(),
    oldPassword: z.string().min(1).optional(),
    password:    z.string().min(6).optional(),
    rePassword:  z.string().min(6).optional(),
  })
  .refine(
    (d) => Object.keys(d).length > 0,
    { message: 'No fields to update' },
  )
  .refine(
    (d) => {
      // If ANY password field is present, ALL three must be present.
      const passKeys = ['oldPassword', 'password', 'rePassword'] as const;
      const presence = passKeys.filter((k) => d[k] !== undefined).length;
      return presence === 0 || presence === 3;
    },
    { message: 'Password change requires oldPassword, password and rePassword' },
  )
  .refine(
    (d) => d.password === undefined || d.password === d.rePassword,
    { message: 'Passwords do not match', path: ['rePassword'] },
  );

export type ListEmployersQuery = z.infer<typeof listEmployersQuerySchema>;
export type UpdateEmployerInput = z.infer<typeof updateEmployerSchema>;
