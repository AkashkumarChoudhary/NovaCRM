import { RequestHandler } from 'express';
import { taskService } from './tasks.service';

export const taskController = {
  list: (async (req, res) => res.json(await taskService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await taskService.create(req.user!, req.body))) as RequestHandler,
  update: (async (req, res) => res.json(await taskService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await taskService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
