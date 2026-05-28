import { Router } from 'express';
import { commentController } from './comments.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createCommentSchema, listCommentsQuery, idParam } from './comments.schemas';

export const commentRoutes = Router();
commentRoutes.use(authenticate);
commentRoutes.get('/', validate({ query: listCommentsQuery }), ah(commentController.list));
commentRoutes.post('/', validate({ body: createCommentSchema }), ah(commentController.create));
commentRoutes.delete('/:id', validate({ params: idParam }), ah(commentController.remove));
