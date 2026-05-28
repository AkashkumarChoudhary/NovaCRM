import { ErrorRequestHandler } from 'express';
import { ApiError } from '../lib/ApiError';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: { message: err.message, code: err.code, details: err.details ?? undefined },
    });
  }
  // Prisma not-found / unique violations get friendly mapping
  if (err?.code === 'P2025') return res.status(404).json({ error: { message: 'Not found', code: 'NOT_FOUND' } });
  if (err?.code === 'P2002') return res.status(409).json({ error: { message: 'Duplicate value', code: 'CONFLICT' } });
  console.error('[unhandled]', err);
  return res.status(500).json({ error: { message: 'Internal server error', code: 'INTERNAL' } });
};
