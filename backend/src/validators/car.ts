import { z } from 'zod';

export const createCarSchema = z.object({
  owner:       z.string().min(2),
  carNumber:   z.string().min(1),
  phoneNumber: z.string().min(1),
  carModel:    z.string().min(1),
  carMark:     z.string().min(1),
  buildDate:   z.string().min(1),
  carVIN:      z.string().optional(),
});

export const updateCarSchema = z
  .object({
    owner:       z.string().min(2).optional(),
    carNumber:   z.string().min(1).optional(),
    phoneNumber: z.string().min(1).optional(),
    carModel:    z.string().min(1).optional(),
    carMark:     z.string().min(1).optional(),
    buildDate:   z.string().min(1).optional(),
    carVIN:      z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'No fields to update',
  });

export const listCarsQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateCarInput = z.infer<typeof createCarSchema>;
export type UpdateCarInput = z.infer<typeof updateCarSchema>;
export type ListCarsQuery = z.infer<typeof listCarsQuerySchema>;
