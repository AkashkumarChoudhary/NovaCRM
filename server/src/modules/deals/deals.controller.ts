import { RequestHandler } from 'express';
import { dealService } from './deals.service';

export const dealController = {
  list: (async (req, res) => res.json(await dealService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await dealService.create(req.user!, req.body))) as RequestHandler,
  getById: (async (req, res) => res.json(await dealService.getById(req.user!, req.params.id))) as RequestHandler,
  update: (async (req, res) => res.json(await dealService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  moveStage: (async (req, res) => res.json(await dealService.moveStage(req.user!, req.params.id, req.body.pipelineStageId))) as RequestHandler,
  remove: (async (req, res) => { await dealService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
