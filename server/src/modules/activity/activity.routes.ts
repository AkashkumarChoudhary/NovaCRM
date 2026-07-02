import { Router } from 'express';
import { z } from 'zod';
import { activityController } from './activity.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';

const listQuery = z.object({ entityType: z.string().min(1), entityId: z.string().uuid() });

export const activityRoutes = Router();
activityRoutes.use(authenticate);
activityRoutes.get('/', validate({ query: listQuery }), ah(activityController.listByEntity));
