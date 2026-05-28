import { Router } from 'express';
import { authRoutes } from './modules/auth/auth.routes';
import { contactRoutes } from './modules/contacts/contacts.routes';
import { companyRoutes } from './modules/companies/companies.routes';
import { stageRoutes } from './modules/stages/stages.routes';
import { dealRoutes } from './modules/deals/deals.routes';
import { taskRoutes } from './modules/tasks/tasks.routes';
import { commentRoutes } from './modules/comments/comments.routes';
import { activityRoutes } from './modules/activity/activity.routes';

export const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/contacts', contactRoutes);
apiRouter.use('/companies', companyRoutes);
apiRouter.use('/pipeline-stages', stageRoutes);
apiRouter.use('/deals', dealRoutes);
apiRouter.use('/tasks', taskRoutes);
apiRouter.use('/comments', commentRoutes);
apiRouter.use('/activity', activityRoutes);
