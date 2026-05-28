import { z } from 'zod';

export const createCompanySchema = z.object({
  name: z.string().min(1),
  website: z.string().url().optional().or(z.literal('')).transform((v) => v || undefined),
  industry: z.string().optional(),
  size: z.string().optional(),
  address: z.record(z.any()).optional(),
  customFields: z.record(z.any()).optional(),
  ownerId: z.string().uuid().optional(),
});
export const updateCompanySchema = createCompanySchema.partial();
export const listCompaniesQuery = z.object({
  q: z.string().optional(),
  ownerId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuery>;
