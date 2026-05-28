import { Router } from 'express';
import { reportController } from './reports.controller';
import { authenticate } from '../../middleware/authenticate';
import { ah } from '../../lib/asyncHandler';

export const reportRoutes = Router();
reportRoutes.use(authenticate);
reportRoutes.get('/sales-summary', ah(reportController.salesSummary));
reportRoutes.get('/activity', ah(reportController.activity));
