import { Router } from 'express';
import { userController } from './users.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { listUsersQuery, updateUserSchema, idParam } from './users.schemas';

export const userRoutes = Router();
userRoutes.use(authenticate);
// list is available to ADMIN and MANAGER (needed for assignment dropdowns)
userRoutes.get('/', authorize('ADMIN', 'MANAGER'), validate({ query: listUsersQuery }), ah(userController.list));
userRoutes.patch('/:id', authorize('ADMIN'), validate({ params: idParam, body: updateUserSchema }), ah(userController.update));
