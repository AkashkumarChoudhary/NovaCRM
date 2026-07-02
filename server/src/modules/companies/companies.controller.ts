import { RequestHandler } from 'express';
import { companyService } from './companies.service';

export const companyController = {
  list: (async (req, res) => res.json(await companyService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await companyService.create(req.user!, req.body))) as RequestHandler,
  getById: (async (req, res) => res.json(await companyService.getById(req.user!, req.params.id))) as RequestHandler,
  update: (async (req, res) => res.json(await companyService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await companyService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
