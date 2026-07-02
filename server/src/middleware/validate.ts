import { RequestHandler } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../lib/ApiError';

type Schemas = { body?: ZodSchema; query?: ZodSchema; params?: ZodSchema };

export const validate = (schemas: Schemas): RequestHandler => (req, _res, next) => {
  try {
    if (schemas.params) req.params = schemas.params.parse(req.params) as any;
    if (schemas.query) req.query = schemas.query.parse(req.query) as any;
    if (schemas.body) req.body = schemas.body.parse(req.body);
    next();
  } catch (err: any) {
    if (err?.issues) return next(ApiError.badRequest('Validation failed', err.issues));
    next(err);
  }
};
