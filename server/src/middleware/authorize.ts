import { RequestHandler } from 'express';
import type { Role } from '@prisma/client';
import { ApiError } from '../lib/ApiError';

export const authorize = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (roles.length && !roles.includes(req.user.role)) return next(ApiError.forbidden());
  next();
};
