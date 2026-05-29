import { RequestHandler } from 'express';
import { activityService } from './activity.service';
import { assertCanAccessEntity } from '../../lib/scope';

export const activityController = {
  listByEntity: (async (req, res) => {
    const entityType = req.query.entityType as 'contact' | 'company' | 'deal' | 'task';
    const entityId = req.query.entityId as string;
    await assertCanAccessEntity(req.user!, entityType, entityId);
    res.json(await activityService.listByEntity(entityType, entityId));
  }) as RequestHandler,
};
