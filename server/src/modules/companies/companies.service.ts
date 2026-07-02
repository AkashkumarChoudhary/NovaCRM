import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, assertCanAccessOwned, AuthUser } from '../../lib/scope';
import type { CreateCompanyInput, UpdateCompanyInput, ListCompaniesQuery } from './companies.schemas';

const NOT_DELETED = { deletedAt: null };

export const companyService = {
  async create(user: AuthUser, input: CreateCompanyInput) {
    const ownerId = input.ownerId && user.role !== 'SALES_REP' ? input.ownerId : user.id;
    return prisma.company.create({
      data: {
        name: input.name,
        website: input.website,
        industry: input.industry,
        size: input.size,
        address: (input.address ?? {}) as Prisma.InputJsonValue,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        ownerId,
      },
    });
  },

  async list(user: AuthUser, query: ListCompaniesQuery) {
    const scope = await ownerScopeWhere(user);
    const where: Prisma.CompanyWhereInput = { ...NOT_DELETED, ...scope };
    if (query.q) where.name = { contains: query.q, mode: 'insensitive' };
    if (query.ownerId) {
      // ADMIN has scope.ownerId === undefined and may filter by any owner.
      // Non-admins may only filter within their own scope.
      if (scope.ownerId && !scope.ownerId.in.includes(query.ownerId)) {
        throw ApiError.forbidden('You cannot filter by that owner');
      }
      where.ownerId = query.ownerId;
    }
    const [total, data] = await Promise.all([
      prisma.company.count({ where }),
      prisma.company.findMany({
        where,
        include: { owner: { select: { id: true, fullName: true } }, _count: { select: { contacts: true, deals: true } } },
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async getById(user: AuthUser, id: string) {
    const company = await prisma.company.findFirst({
      where: { id, ...NOT_DELETED },
      include: {
        owner: { select: { id: true, fullName: true } },
        contacts: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 100 },
        deals: { where: { deletedAt: null }, include: { pipelineStage: true }, orderBy: { createdAt: 'desc' }, take: 100 },
      },
    });
    if (!company) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, company.ownerId);
    return company;
  },

  async update(user: AuthUser, id: string, input: UpdateCompanyInput) {
    const existing = await prisma.company.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const data: Prisma.CompanyUpdateInput = { ...input } as any;
    if (input.address) data.address = input.address as Prisma.InputJsonValue;
    if (input.customFields) data.customFields = input.customFields as Prisma.InputJsonValue;
    delete (data as any).ownerId;
    if (input.ownerId && user.role !== 'SALES_REP') data.owner = { connect: { id: input.ownerId } };
    return prisma.company.update({ where: { id }, data });
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.company.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, existing.ownerId);
    await prisma.company.update({ where: { id }, data: { deletedAt: new Date() } });
  },
};
