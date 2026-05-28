import type { Role } from '@prisma/client';
import { prisma } from '../config/prisma';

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
    const { ApiError } = await import('./ApiError');
    throw ApiError.forbidden('You do not have access to this record');
  }
}
