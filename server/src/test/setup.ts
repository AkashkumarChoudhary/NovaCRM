import { beforeAll, beforeEach } from 'vitest';
import * as dotenv from 'dotenv';
import { execSync } from 'node:child_process';

dotenv.config({ path: '.env.test', override: true });

import { prisma } from '../config/prisma';

beforeAll(() => {
  // Apply migrations to the test DB once.
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
  });
});

beforeEach(async () => {
  // Truncate all data between tests, keeping schema + triggers.
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE "Comment","ActivityLog","Task","Deal","Contact","Company","PipelineStage","Setting","User"
    RESTART IDENTITY CASCADE;
  `);
});
