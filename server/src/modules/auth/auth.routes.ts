import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { ah } from '../../lib/asyncHandler';
import { loginSchema, registerSchema } from './auth.schemas';

export const authRoutes = Router();

authRoutes.post('/register', authenticate, authorize('ADMIN'), validate({ body: registerSchema }), ah(authController.register));
authRoutes.post('/login', validate({ body: loginSchema }), ah(authController.login));
authRoutes.post('/refresh', ah(authController.refresh));
authRoutes.post('/logout', ah(authController.logout));
authRoutes.get('/me', authenticate, ah(authController.me));
