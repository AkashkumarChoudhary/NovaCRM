import { Router } from 'express';
import { authRoutes } from './modules/auth/auth.routes';
import { contactRoutes } from './modules/contacts/contacts.routes';

export const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/contacts', contactRoutes);
