import { z } from 'zod';

export const contactStatus = z.enum(['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER']);

export const createContactSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  companyId: z.string().uuid().optional(),
  leadSource: z.string().optional(),
  status: contactStatus.default('LEAD'),
  notes: z.string().optional(),
  customFields: z.record(z.any()).optional(),
  ownerId: z.string().uuid().optional(), // ADMIN/MANAGER may assign; defaults to creator
});

export const updateContactSchema = createContactSchema.partial();

export const listContactsQuery = z.object({
  q: z.string().optional(),
  status: contactStatus.optional(),
  ownerId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParam = z.object({ id: z.string().uuid() });

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type ListContactsQuery = z.infer<typeof listContactsQuery>;
