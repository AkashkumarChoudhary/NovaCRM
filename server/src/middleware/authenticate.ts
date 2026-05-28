import { RequestHandler } from 'express';
import { verifyAccessToken } from '../lib/tokens';
import { ApiError } from '../lib/ApiError';

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  const token = bearer ?? (req.cookies?.accessToken as string | undefined);
  if (!token) return next(ApiError.unauthorized('Missing access token'));
  try {
    const claims = verifyAccessToken(token);
    req.user = { id: claims.sub, role: claims.role };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token'));
  }
};
