import { z } from 'zod';

const partSchema = z.object({
  partName:     z.string().min(1),
  servicePrice: z.number(),
  clientPrice:  z.number(),
});

export const createRepairSchema = z.object({
  service:              z.array(z.string().min(1)).min(1),
  parts:                z.array(partSchema).default([]),
  priceForLabor:        z.number(),
  note:                 z.string().optional(),
  createDate:           z.string().min(1),
  endDate:              z.string().optional(),
  finished:             z.boolean(),
  paid:                 z.boolean(),
  companyHoldRepairs:   z.boolean(),
  worker:               z.string().min(1),
});

export const updateRepairSchema = z
  .object({
    service:        z.array(z.string().min(1)).optional(),
    parts:          z.array(partSchema).optional(),
    priceForLabor:  z.number().optional(),
    note:           z.string().optional(),
    createDate:     z.string().optional(),
    endDate:        z.string().optional(),
    finished:       z.boolean().optional(),
    paid:           z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'No fields to update' });

export const finishRepairSchema = z.object({
  finished: z.boolean(),
  paid:     z.boolean(),
  endDate:  z.string().min(1),
});

export const listRepairsQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateRepairInput = z.infer<typeof createRepairSchema>;
export type UpdateRepairInput = z.infer<typeof updateRepairSchema>;
export type FinishRepairInput = z.infer<typeof finishRepairSchema>;
export type ListRepairsQuery  = z.infer<typeof listRepairsQuerySchema>;
