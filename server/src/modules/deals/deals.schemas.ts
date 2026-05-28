import { z } from 'zod';

export const createDealSchema = z.object({
  title: z.string().min(1),
  value: z.coerce.number().min(0).default(0),
  currency: z.string().length(3).default('USD'),
  pipelineStageId: z.string().uuid(),
  contactId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  expectedCloseDate: z.coerce.date().optional(),
  probability: z.coerce.number().int().min(0).max(100).default(0),
  customFields: z.record(z.any()).optional(),
  ownerId: z.string().uuid().optional(),
});
export const updateDealSchema = createDealSchema.partial();
export const moveStageSchema = z.object({ pipelineStageId: z.string().uuid() });
export const listDealsQuery = z.object({
  pipelineStageId: z.string().uuid().optional(),
  ownerId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export const idParam = z.object({ id: z.string().uuid() });
// Use the Zod *input* type so callers may omit fields that have schema
// defaults (value/currency/probability). HTTP requests are parsed by Zod
// (defaults applied) before reaching the service; the Prisma create input
// also treats these columns as optional (they carry DB defaults).
export type CreateDealInput = z.input<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
export type ListDealsQuery = z.infer<typeof listDealsQuery>;
