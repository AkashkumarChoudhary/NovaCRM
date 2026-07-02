import { Response } from 'express';
import { env } from '../config/env';

const base = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('accessToken', accessToken, { ...base, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
}
export function clearAuthCookies(res: Response) {
  res.clearCookie('accessToken', base);
  res.clearCookie('refreshToken', base);
}
