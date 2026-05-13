import { z } from 'zod';

export const batchRepairItemSchema = z
  .object({
    id:            z.string().min(1),
    service:       z.array(z.string().min(1)).optional(),
    priceForLabor: z.number().optional(),
    note:          z.string().optional(),
    createDate:    z.string().optional(),
    endDate:       z.string().optional(),
    finished:      z.boolean().optional(),
    paid:          z.boolean().optional(),
  })
  .refine(
    (d) => Object.keys(d).filter((k) => k !== 'id').length > 0,
    { message: 'Each item must have at least one update field besides id' },
  );

export const batchUpdateRepairsSchema = z.object({
  repairs: z.array(batchRepairItemSchema).min(1),
});

export type BatchUpdateRepairsInput = z.infer<typeof batchUpdateRepairsSchema>;
export type BatchRepairItem = z.infer<typeof batchRepairItemSchema>;
