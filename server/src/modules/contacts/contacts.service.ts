import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, assertCanAccessOwned, AuthUser } from '../../lib/scope';
import { activityService } from '../activity/activity.service';
import type { CreateContactInput, UpdateContactInput, ListContactsQuery } from './contacts.schemas';

const NOT_DELETED = { deletedAt: null };

export const contactService = {
  async create(user: AuthUser, input: CreateContactInput) {
    const ownerId = input.ownerId && user.role !== 'SALES_REP' ? input.ownerId : user.id;
    const contact = await prisma.contact.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        jobTitle: input.jobTitle,
        companyId: input.companyId,
        leadSource: input.leadSource,
        status: input.status,
        notes: input.notes,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        ownerId,
      },
    });
    await activityService.log({ userId: user.id, entityType: 'contact', entityId: contact.id, action: 'created', changes: { firstName: contact.firstName, lastName: contact.lastName } });
    return contact;
  },

  async list(user: AuthUser, query: ListContactsQuery) {
    const scope = await ownerScopeWhere(user);
    const where: Prisma.ContactWhereInput = { ...NOT_DELETED, ...scope };
    if (query.status) where.status = query.status;
    if (query.ownerId) {
      // ADMIN has scope.ownerId === undefined and may filter by any owner.
      // Non-admins may only filter within their own scope.
      if (scope.ownerId && !scope.ownerId.in.includes(query.ownerId)) {
        throw ApiError.forbidden('You cannot filter by that owner');
      }
      where.ownerId = query.ownerId;
    }

    // Full-text search via raw query returning ids, then hydrate (keeps ordering by rank).
    let idFilter: string[] | undefined;
    if (query.q && query.q.trim()) {
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Contact"
        WHERE "deletedAt" IS NULL
          AND "searchVector" @@ plainto_tsquery('simple', ${query.q})
        ORDER BY ts_rank("searchVector", plainto_tsquery('simple', ${query.q})) DESC
        LIMIT 500;`;
      idFilter = rows.map((r) => r.id);
      if (idFilter.length === 0) return { data: [], meta: { page: query.page, pageSize: query.pageSize, total: 0 } };
      where.id = { in: idFilter };
    }

    const [total, data] = await Promise.all([
      prisma.contact.count({ where }),
      prisma.contact.findMany({
        where,
        include: { company: { select: { id: true, name: true } }, owner: { select: { id: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async getById(user: AuthUser, id: string) {
    const contact = await prisma.contact.findFirst({
      where: { id, ...NOT_DELETED },
      include: {
        company: true,
        owner: { select: { id: true, fullName: true, avatarUrl: true } },
        deals: { where: { deletedAt: null }, take: 5, orderBy: { createdAt: 'desc' }, include: { pipelineStage: true } },
        tasks: { where: { deletedAt: null }, take: 5, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!contact) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, contact.ownerId);
    const activities = await activityService.listByEntity('contact', id);
    return { ...contact, activities };
  },

  async update(user: AuthUser, id: string, input: UpdateContactInput) {
    const existing = await prisma.contact.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const data: Prisma.ContactUpdateInput = { ...input } as any;
    if (input.customFields) data.customFields = input.customFields as Prisma.InputJsonValue;
    if (input.ownerId && user.role !== 'SALES_REP') data.owner = { connect: { id: input.ownerId } };
    delete (data as any).ownerId;
    const updated = await prisma.contact.update({ where: { id }, data });
    await activityService.log({ userId: user.id, entityType: 'contact', entityId: id, action: 'updated', changes: input as Prisma.InputJsonValue });
    return updated;
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.contact.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, existing.ownerId);
    await prisma.contact.update({ where: { id }, data: { deletedAt: new Date() } });
    await activityService.log({ userId: user.id, entityType: 'contact', entityId: id, action: 'deleted' });
  },
};
