import { RequestHandler } from 'express';
import { activityService } from './activity.service';

export const activityController = {
  listByEntity: (async (req, res) =>
    res.json(await activityService.listByEntity(req.query.entityType as string, req.query.entityId as string))) as RequestHandler,
};
