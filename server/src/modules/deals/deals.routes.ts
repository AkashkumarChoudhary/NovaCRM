import { Router } from 'express';
import { dealController } from './deals.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createDealSchema, updateDealSchema, moveStageSchema, listDealsQuery, idParam } from './deals.schemas';

export const dealRoutes = Router();
dealRoutes.use(authenticate);
dealRoutes.get('/', validate({ query: listDealsQuery }), ah(dealController.list));
dealRoutes.post('/', validate({ body: createDealSchema }), ah(dealController.create));
dealRoutes.get('/:id', validate({ params: idParam }), ah(dealController.getById));
dealRoutes.patch('/:id/stage', validate({ params: idParam, body: moveStageSchema }), ah(dealController.moveStage));
dealRoutes.patch('/:id', validate({ params: idParam, body: updateDealSchema }), ah(dealController.update));
dealRoutes.delete('/:id', validate({ params: idParam }), ah(dealController.remove));
