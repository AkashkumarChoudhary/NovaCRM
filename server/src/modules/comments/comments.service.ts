import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { AuthUser } from '../../lib/scope';
import type { CreateCommentInput } from './comments.schemas';

export const commentService = {
  create(userId: string, input: CreateCommentInput) {
    return prisma.comment.create({
      data: { userId, entityType: input.entityType, entityId: input.entityId, body: input.body },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },
  listByEntity(entityType: string, entityId: string) {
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
