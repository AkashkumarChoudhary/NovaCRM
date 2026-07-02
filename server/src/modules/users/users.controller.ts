import { RequestHandler } from 'express';
import { userService } from './users.service';

export const userController = {
  list: (async (req, res) => res.json(await userService.list(req.query as any))) as RequestHandler,
  update: (async (req, res) => res.json(await userService.update(req.params.id, req.body))) as RequestHandler,
};
