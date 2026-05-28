import { Router } from 'express';
import { taskController } from './tasks.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createTaskSchema, updateTaskSchema, listTasksQuery, idParam } from './tasks.schemas';

export const taskRoutes = Router();
taskRoutes.use(authenticate);
taskRoutes.get('/', validate({ query: listTasksQuery }), ah(taskController.list));
taskRoutes.post('/', validate({ body: createTaskSchema }), ah(taskController.create));
taskRoutes.patch('/:id', validate({ params: idParam, body: updateTaskSchema }), ah(taskController.update));
taskRoutes.delete('/:id', validate({ params: idParam }), ah(taskController.remove));
