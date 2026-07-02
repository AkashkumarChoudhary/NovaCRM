import { z } from 'zod';
export const createCommentSchema = z.object({
  entityType: z.enum(['contact', 'company', 'deal', 'task']),
  entityId: z.string().uuid(),
  body: z.string().min(1).max(5000),
});
export const listCommentsQuery = z.object({
  entityType: z.enum(['contact', 'company', 'deal', 'task']),
  entityId: z.string().uuid(),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
