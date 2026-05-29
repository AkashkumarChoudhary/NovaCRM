import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, assertCanAccessOwned, AuthUser } from '../../lib/scope';
import { activityService } from '../activity/activity.service';
import { emitDealUpdated } from '../../realtime/events';
import type { CreateDealInput, UpdateDealInput, ListDealsQuery } from './deals.schemas';

const NOT_DELETED = { deletedAt: null };
const dealInclude = {
  pipelineStage: true,
  owner: { select: { id: true, fullName: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  company: { select: { id: true, name: true } },
} satisfies Prisma.DealInclude;

export const dealService = {
  async create(user: AuthUser, input: CreateDealInput) {
    const ownerId = input.ownerId && user.role !== 'SALES_REP' ? input.ownerId : user.id;
    const deal = await prisma.deal.create({
      data: {
        title: input.title,
        value: new Prisma.Decimal(input.value ?? 0),
        currency: input.currency,
        pipelineStageId: input.pipelineStageId,
        contactId: input.contactId,
        companyId: input.companyId,
        expectedCloseDate: input.expectedCloseDate,
        probability: input.probability,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        ownerId,
      },
      include: dealInclude,
    });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: deal.id, action: 'created', changes: { title: deal.title } });
    emitDealUpdated(deal);
    return deal;
  },

  async list(user: AuthUser, query: ListDealsQuery) {
    const scope = await ownerScopeWhere(user);
    const where: Prisma.DealWhereInput = { ...NOT_DELETED, ...scope };
    if (query.pipelineStageId) where.pipelineStageId = query.pipelineStageId;
    if (query.ownerId) {
      // ADMIN has scope.ownerId === undefined and may filter by any owner.
      // Non-admins may only filter within their own scope.
      if (scope.ownerId && !scope.ownerId.in.includes(query.ownerId)) {
        throw ApiError.forbidden('You cannot filter by that owner');
      }
      where.ownerId = query.ownerId;
    }
    if (query.companyId) where.companyId = query.companyId;
    if (query.contactId) where.contactId = query.contactId;
    const [total, data] = await Promise.all([
      prisma.deal.count({ where }),
      prisma.deal.findMany({ where, include: dealInclude, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async getById(user: AuthUser, id: string) {
    const deal = await prisma.deal.findFirst({
      where: { id, ...NOT_DELETED },
      include: { ...dealInclude, tasks: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } } },
    });
    if (!deal) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, deal.ownerId);
    const activities = await activityService.listByEntity('deal', id);
    return { ...deal, activities };
  },

  async update(user: AuthUser, id: string, input: UpdateDealInput) {
    const existing = await prisma.deal.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const data: Prisma.DealUpdateInput = { ...input } as any;
    if (input.value !== undefined) data.value = new Prisma.Decimal(input.value);
    if (input.customFields) data.customFields = input.customFields as Prisma.InputJsonValue;
    delete (data as any).ownerId;
    delete (data as any).pipelineStageId; // stage moves go through moveStage
    if (input.ownerId && user.role !== 'SALES_REP') data.owner = { connect: { id: input.ownerId } };
    const updated = await prisma.deal.update({ where: { id }, data, include: dealInclude });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: id, action: 'updated', changes: input as Prisma.InputJsonValue });
    emitDealUpdated(updated);
    return updated;
  },

  async moveStage(user: AuthUser, id: string, pipelineStageId: string) {
    const existing = await prisma.deal.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const updated = await prisma.deal.update({ where: { id }, data: { pipelineStageId }, include: dealInclude });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: id, action: 'stage_changed', changes: { from: existing.pipelineStageId, to: pipelineStageId } });
    emitDealUpdated(updated);
    return updated;
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.deal.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, existing.ownerId);
    await prisma.deal.update({ where: { id }, data: { deletedAt: new Date() } });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: id, action: 'deleted' });
  },
};
