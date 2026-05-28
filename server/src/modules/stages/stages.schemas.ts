import { z } from 'zod';
export const createStageSchema = z.object({
  name: z.string().min(1),
  orderIndex: z.coerce.number().int().min(0),
  color: z.string().optional(),
});
export const reorderSchema = z.object({
  order: z.array(z.object({ id: z.string().uuid(), orderIndex: z.number().int().min(0) })).min(1),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateStageInput = z.infer<typeof createStageSchema>;
