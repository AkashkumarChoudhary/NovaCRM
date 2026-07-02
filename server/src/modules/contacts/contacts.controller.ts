import { RequestHandler } from 'express';
import { contactService } from './contacts.service';

export const contactController = {
  list: (async (req, res) => res.json(await contactService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await contactService.create(req.user!, req.body))) as RequestHandler,
  getById: (async (req, res) => res.json(await contactService.getById(req.user!, req.params.id))) as RequestHandler,
  update: (async (req, res) => res.json(await contactService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await contactService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
