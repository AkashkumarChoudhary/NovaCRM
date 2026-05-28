import { Router } from 'express';
import { stageController } from './stages.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createStageSchema, reorderSchema, idParam } from './stages.schemas';

export const stageRoutes = Router();
stageRoutes.use(authenticate);
stageRoutes.get('/', ah(stageController.list));
stageRoutes.post('/', authorize('ADMIN', 'MANAGER'), validate({ body: createStageSchema }), ah(stageController.create));
stageRoutes.put('/reorder', authorize('ADMIN', 'MANAGER'), validate({ body: reorderSchema }), ah(stageController.reorder));
stageRoutes.delete('/:id', authorize('ADMIN'), validate({ params: idParam }), ah(stageController.remove));
