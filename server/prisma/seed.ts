import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@novacrm.dev';
  const passwordHash = await bcrypt.hash('Admin123!', 10);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, fullName: 'NovaCRM Admin', role: 'ADMIN', passwordHash },
  });

  const stages = [
    { name: 'Lead', orderIndex: 0, color: '#94a3b8' },
    { name: 'Qualified', orderIndex: 1, color: '#60a5fa' },
    { name: 'Proposal', orderIndex: 2, color: '#818cf8' },
    { name: 'Negotiation', orderIndex: 3, color: '#a78bfa' },
    { name: 'Won', orderIndex: 4, color: '#34d399' },
    { name: 'Lost', orderIndex: 5, color: '#f87171' },
  ];
  for (const s of stages) {
    const existing = await prisma.pipelineStage.findFirst({ where: { name: s.name } });
    if (!existing) await prisma.pipelineStage.create({ data: s });
  }
  console.log('Seed complete: admin@novacrm.dev / Admin123!');
}

main().finally(() => prisma.$disconnect());
