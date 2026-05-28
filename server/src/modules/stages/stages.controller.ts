import { RequestHandler } from 'express';
import { stageService } from './stages.service';

export const stageController = {
  list: (async (_req, res) => res.json(await stageService.list())) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await stageService.create(req.body))) as RequestHandler,
  reorder: (async (req, res) => res.json(await stageService.reorder(req.body.order))) as RequestHandler,
  remove: (async (req, res) => { await stageService.remove(req.params.id); res.status(204).end(); }) as RequestHandler,
};
