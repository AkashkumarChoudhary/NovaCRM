import { prisma } from '../../config/prisma';
import { Prisma } from '@prisma/client';

export interface LogInput {
  userId: string; entityType: string; entityId: string; action: string;
  changes?: Prisma.InputJsonValue;
}

export const activityService = {
  log(input: LogInput) {
    return prisma.activityLog.create({
      data: {
        userId: input.userId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        changes: input.changes ?? {},
      },
    });
  },
  listByEntity(entityType: string, entityId: string) {
    return prisma.activityLog.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },
};
