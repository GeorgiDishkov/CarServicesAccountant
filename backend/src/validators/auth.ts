import { z } from 'zod';

export const registerCompanySchema = z
  .object({
    email: z.string().email(),
    username: z.string().min(2),
    password: z.string().min(6),
    rePassword: z.string().min(6),
  })
  .refine((d) => d.password === d.rePassword, {
    message: 'Passwords do not match',
    path: ['rePassword'],
  });

export const registerEmployeeSchema = z
  .object({
    email: z.string().email(),
    username: z.string().min(2),
    password: z.string().min(6),
    rePassword: z.string().min(6),
    phoneNumber: z.string().min(3),
    role: z.enum(['employee', 'manager', 'admin']),
    companyID: z.string().min(1),
  })
  .refine((d) => d.password === d.rePassword, {
    message: 'Passwords do not match',
    path: ['rePassword'],
  });

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterCompanyInput = z.infer<typeof registerCompanySchema>;
export type RegisterEmployeeInput = z.infer<typeof registerEmployeeSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
