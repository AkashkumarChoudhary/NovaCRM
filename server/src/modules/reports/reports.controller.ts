import { RequestHandler } from 'express';
import { reportService } from './reports.service';

export const reportController = {
  salesSummary: (async (req, res) => res.json(await reportService.salesSummary(req.user!))) as RequestHandler,
  activity: (async (req, res) => res.json(await reportService.activity(req.user!, Number(req.query.days ?? 30)))) as RequestHandler,
};
