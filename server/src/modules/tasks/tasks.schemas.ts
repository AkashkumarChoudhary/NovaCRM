import { z } from 'zod';
export const taskPriority = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const taskStatus = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);

export const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  dueDate: z.coerce.date().optional(),
  priority: taskPriority.default('MEDIUM'),
  status: taskStatus.default('PENDING'),
  assignedToId: z.string().uuid(),
  relatedContactId: z.string().uuid().optional(),
  relatedDealId: z.string().uuid().optional(),
});
export const updateTaskSchema = createTaskSchema.partial();
export const listTasksQuery = z.object({
  mine: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  assignedToId: z.string().uuid().optional(),
  relatedDealId: z.string().uuid().optional(),
  relatedContactId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuery>;
