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
