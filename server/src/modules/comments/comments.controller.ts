import { RequestHandler } from 'express';
import { commentService } from './comments.service';

export const commentController = {
  list: (async (req, res) => res.json(await commentService.listByEntity(req.query.entityType as string, req.query.entityId as string))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await commentService.create(req.user!.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await commentService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
