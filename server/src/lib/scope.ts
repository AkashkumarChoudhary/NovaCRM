import type { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from './ApiError';

export interface AuthUser { id: string; role: Role }

/** Returns a Prisma `where` fragment scoping owner-based records by RBAC. */
export async function ownerScopeWhere(user: AuthUser): Promise<{ ownerId?: { in: string[] } }> {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'SALES_REP') return { ownerId: { in: [user.id] } };
  // MANAGER: self + direct reports
  const reports = await prisma.user.findMany({ where: { managerId: user.id }, select: { id: true } });
  return { ownerId: { in: [user.id, ...reports.map((r) => r.id)] } };
}

/** Throws 403 unless the record's ownerId is within the user's scope. */
export async function assertCanAccessOwned(user: AuthUser, ownerId: string): Promise<void> {
  const scope = await ownerScopeWhere(user);
  if (!scope.ownerId) return; // ADMIN
  if (!scope.ownerId.in.includes(ownerId)) {
    throw ApiError.forbidden('You do not have access to this record');
  }
}

/**
 * Throws 404 if the entity does not exist, or 403 if the user cannot access it
 * by RBAC ownership rules. Used to gate cross-cutting reads/writes (comments,
 * activity) that reference an entity by (type, id).
 */
export async function assertCanAccessEntity(
  user: AuthUser,
  entityType: 'contact' | 'company' | 'deal' | 'task',
  entityId: string,
): Promise<void> {
  if (entityType === 'contact') {
    const contact = await prisma.contact.findFirst({ where: { id: entityId, deletedAt: null }, select: { ownerId: true } });
    if (!contact) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, contact.ownerId);
    return;
  }
  if (entityType === 'company') {
    const company = await prisma.company.findFirst({ where: { id: entityId, deletedAt: null }, select: { ownerId: true } });
    if (!company) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, company.ownerId);
    return;
  }
  if (entityType === 'deal') {
    const deal = await prisma.deal.findFirst({ where: { id: entityId, deletedAt: null }, select: { ownerId: true } });
    if (!deal) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, deal.ownerId);
    return;
  }
  // task
  const task = await prisma.task.findFirst({ where: { id: entityId, deletedAt: null }, select: { assignedToId: true, createdById: true } });
  if (!task) throw ApiError.notFound('Task not found');
  if (user.role === 'ADMIN' || task.createdById === user.id) return;
  await assertCanAccessOwned(user, task.assignedToId);
}
