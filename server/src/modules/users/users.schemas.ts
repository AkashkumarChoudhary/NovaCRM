import { z } from 'zod';
export const listUsersQuery = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});
export const updateUserSchema = z.object({
  fullName: z.string().min(1).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES_REP']).optional(),
  isActive: z.boolean().optional(),
  managerId: z.string().uuid().nullable().optional(),
  avatarUrl: z.string().optional(),
});
export const idParam = z.object({ id: z.string().uuid() });
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuery>;
