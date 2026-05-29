import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { AuthUser, assertCanAccessEntity } from '../../lib/scope';
import { emitCommentNew } from '../../realtime/events';
import type { CreateCommentInput } from './comments.schemas';

type EntityType = 'contact' | 'company' | 'deal' | 'task';

export const commentService = {
  async create(user: AuthUser, input: CreateCommentInput) {
    await assertCanAccessEntity(user, input.entityType, input.entityId);
    const comment = await prisma.comment.create({
      data: { userId: user.id, entityType: input.entityType, entityId: input.entityId, body: input.body },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
    emitCommentNew({ ...comment, entityType: comment.entityType, entityId: comment.entityId });
    return comment;
  },
  async listByEntity(user: AuthUser, entityType: EntityType, entityId: string) {
    await assertCanAccessEntity(user, entityType, entityId);
    return prisma.comment.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },
  async remove(user: AuthUser, id: string) {
    const comment = await prisma.comment.findUnique({ where: { id } });
    if (!comment) throw ApiError.notFound('Comment not found');
    if (user.role !== 'ADMIN' && comment.userId !== user.id) throw ApiError.forbidden('Cannot delete this comment');
    await prisma.comment.delete({ where: { id } });
  },
};
