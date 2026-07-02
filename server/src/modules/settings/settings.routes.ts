import { Router } from 'express';
import { settingsController } from './settings.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { customFieldsConfig } from './settings.schemas';

export const settingsRoutes = Router();
settingsRoutes.use(authenticate);
settingsRoutes.get('/custom-fields', ah(settingsController.getCustomFields));
settingsRoutes.put('/custom-fields', authorize('ADMIN'), validate({ body: customFieldsConfig }), ah(settingsController.setCustomFields));
