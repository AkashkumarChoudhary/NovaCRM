import { prisma } from '../config/prisma';
import { hashPassword } from '../lib/password';
import type { Role } from '@prisma/client';

let seq = 0;
const uniq = () => `${Date.now()}-${seq++}`;
let stageSeq = 0;

export async function makeUser(overrides: Partial<{
  email: string; fullName: string; role: Role; password: string; isActive: boolean; managerId: string | null;
}> = {}) {
  const password = overrides.password ?? 'Passw0rd!';
  return prisma.user.create({
    data: {
      email: overrides.email ?? `user-${uniq()}@test.dev`,
      fullName: overrides.fullName ?? 'Test User',
      role: overrides.role ?? 'SALES_REP',
      isActive: overrides.isActive ?? true,
      managerId: overrides.managerId ?? null,
      passwordHash: await hashPassword(password),
    },
  });
}

export async function makeStage(name = 'Lead', orderIndex = stageSeq++) {
  return prisma.pipelineStage.create({ data: { name, orderIndex } });
}

export async function makeContact(ownerId: string, overrides: Partial<{ firstName: string; lastName: string }> = {}) {
  return prisma.contact.create({
    data: {
      firstName: overrides.firstName ?? 'First',
      lastName: overrides.lastName ?? 'Last',
      ownerId,
    },
  });
}

export async function makeCompany(ownerId: string, overrides: Partial<{ name: string }> = {}) {
  return prisma.company.create({
    data: { name: overrides.name ?? `Company-${uniq()}`, ownerId },
  });
}

export async function makeDeal(ownerId: string, pipelineStageId: string, overrides: Partial<{ title: string; value: number }> = {}) {
  return prisma.deal.create({
    data: {
      title: overrides.title ?? 'Deal',
      value: overrides.value ?? 0,
      ownerId,
      pipelineStageId,
    },
  });
}

export async function makeTask(assignedToId: string, createdById: string, overrides: Partial<{ title: string }> = {}) {
  return prisma.task.create({
    data: {
      title: overrides.title ?? 'Task',
      assignedToId,
      createdById,
    },
  });
}
