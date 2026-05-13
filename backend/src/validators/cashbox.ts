import { z } from 'zod';

export const updateCashboxSchema = z
  .object({
    totalAmount:     z.number().optional(),
    totalForMonth:   z.number().optional(),
    additionalCosts: z.number().optional(),
    employersSalary: z.number().optional(),
    profit:          z.number().optional(),
    cost:            z.number().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'No fields to update' });

export type UpdateCashboxInput = z.infer<typeof updateCashboxSchema>;
