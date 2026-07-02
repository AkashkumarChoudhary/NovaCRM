import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { UpdateUserInput, ListUsersQuery } from './users.schemas';

const publicSelect = {
  id: true, email: true, fullName: true, avatarUrl: true, role: true, isActive: true, managerId: true, createdAt: true,
} satisfies Prisma.UserSelect;

export const userService = {
  async list(query: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {};
    if (query.q) where.OR = [{ fullName: { contains: query.q, mode: 'insensitive' } }, { email: { contains: query.q, mode: 'insensitive' } }];
    const [total, data] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({ where, select: publicSelect, orderBy: { fullName: 'asc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },
  update(id: string, input: UpdateUserInput) {
    return prisma.user.update({ where: { id }, data: input, select: publicSelect });
  },
};
