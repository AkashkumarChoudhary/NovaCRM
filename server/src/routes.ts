import { Router } from 'express';
import { authRoutes } from './modules/auth/auth.routes';
import { contactRoutes } from './modules/contacts/contacts.routes';
import { companyRoutes } from './modules/companies/companies.routes';
import { stageRoutes } from './modules/stages/stages.routes';

export const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/contacts', contactRoutes);
apiRouter.use('/companies', companyRoutes);
apiRouter.use('/pipeline-stages', stageRoutes);
