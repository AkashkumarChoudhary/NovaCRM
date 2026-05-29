import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, AuthUser } from '../../lib/scope';
import { activityService } from '../activity/activity.service';
import { emitTaskAssigned } from '../../realtime/events';
import type { CreateTaskInput, UpdateTaskInput, ListTasksQuery } from './tasks.schemas';

const NOT_DELETED = { deletedAt: null };
const taskInclude = {
  assignedTo: { select: { id: true, fullName: true, avatarUrl: true } },
  createdBy: { select: { id: true, fullName: true } },
  relatedContact: { select: { id: true, firstName: true, lastName: true } },
  relatedDeal: { select: { id: true, title: true } },
} satisfies Prisma.TaskInclude;

export const taskService = {
  async create(user: AuthUser, input: CreateTaskInput) {
    const task = await prisma.task.create({
      data: { ...input, createdById: user.id },
      include: taskInclude,
    });
    await activityService.log({ userId: user.id, entityType: 'task', entityId: task.id, action: 'created', changes: { title: task.title, assignedToId: task.assignedToId } });
    if (task.assignedToId) emitTaskAssigned(task.assignedToId, task);
    return task;
  },

  async list(user: AuthUser, query: ListTasksQuery) {
    const where: Prisma.TaskWhereInput = { ...NOT_DELETED };
    const scope = await ownerScopeWhere(user);
    if (query.mine) where.assignedToId = user.id;
    else {
      // non-mine listing respects RBAC: reps see tasks they created or are assigned;
      // managers/admins see within their owner scope (by assignee ownership proxy).
      if (user.role === 'SALES_REP') where.OR = [{ assignedToId: user.id }, { createdById: user.id }];
      else if (scope.ownerId) where.assignedToId = { in: scope.ownerId.in };
    }
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.assignedToId) {
      // Non-admins may only filter within their own scope; a stray ?assignedToId
      // must not widen access beyond what RBAC above already allows.
      if (scope.ownerId && !scope.ownerId.in.includes(query.assignedToId)) {
        throw ApiError.forbidden('You cannot filter by that assignee');
      }
      where.assignedToId = query.assignedToId;
    }
    if (query.relatedDealId) where.relatedDealId = query.relatedDealId;
    if (query.relatedContactId) where.relatedContactId = query.relatedContactId;

    const [total, data] = await Promise.all([
      prisma.task.count({ where }),
      prisma.task.findMany({ where, include: taskInclude, orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async update(user: AuthUser, id: string, input: UpdateTaskInput) {
    const existing = await prisma.task.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Task not found');
    if (user.role === 'SALES_REP' && existing.assignedToId !== user.id && existing.createdById !== user.id) {
      throw ApiError.forbidden('You cannot modify this task');
    }
    const data: Prisma.TaskUpdateInput = { ...input } as Prisma.TaskUpdateInput;
    if (input.status === 'COMPLETED' && !existing.completedAt) data.completedAt = new Date();
    if (input.status && input.status !== 'COMPLETED') data.completedAt = null;
    const updated = await prisma.task.update({ where: { id }, data, include: taskInclude });
    const action = input.assignedToId && input.assignedToId !== existing.assignedToId ? 'assigned' : 'updated';
    await activityService.log({ userId: user.id, entityType: 'task', entityId: id, action, changes: input as Prisma.InputJsonValue });
    if (action === 'assigned' && updated.assignedToId) emitTaskAssigned(updated.assignedToId, updated);
    return updated;
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.task.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Task not found');
    if (user.role === 'SALES_REP' && existing.createdById !== user.id && existing.assignedToId !== user.id) {
      throw ApiError.forbidden('You cannot delete this task');
    }
    await prisma.task.update({ where: { id }, data: { deletedAt: new Date() } });
    await activityService.log({ userId: user.id, entityType: 'task', entityId: id, action: 'deleted' });
  },
};
