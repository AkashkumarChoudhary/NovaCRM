import { Router } from 'express';
import { contactController } from './contacts.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createContactSchema, updateContactSchema, listContactsQuery, idParam } from './contacts.schemas';

export const contactRoutes = Router();
contactRoutes.use(authenticate);
contactRoutes.get('/', validate({ query: listContactsQuery }), ah(contactController.list));
contactRoutes.post('/', validate({ body: createContactSchema }), ah(contactController.create));
contactRoutes.get('/:id', validate({ params: idParam }), ah(contactController.getById));
contactRoutes.patch('/:id', validate({ params: idParam, body: updateContactSchema }), ah(contactController.update));
contactRoutes.delete('/:id', validate({ params: idParam }), ah(contactController.remove));
