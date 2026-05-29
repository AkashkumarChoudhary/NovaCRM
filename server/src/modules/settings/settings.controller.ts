import { RequestHandler } from 'express';
import { settingsService } from './settings.service';

export const settingsController = {
  getCustomFields: (async (_req, res) => res.json(await settingsService.getCustomFields())) as RequestHandler,
  setCustomFields: (async (req, res) => res.json(await settingsService.setCustomFields(req.body))) as RequestHandler,
};
