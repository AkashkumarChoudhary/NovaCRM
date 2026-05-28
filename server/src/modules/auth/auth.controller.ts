import { RequestHandler } from 'express';
import { authService } from './auth.service';
import { setAuthCookies, clearAuthCookies } from '../../lib/cookies';

export const authController = {
  register: (async (req, res) => {
    const user = await authService.register(req.body);
    res.status(201).json(user);
  }) as RequestHandler,

  login: (async (req, res) => {
    const { email, password } = req.body;
    const { accessToken, refreshToken, user } = await authService.login(email, password);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ accessToken, refreshToken, user });
  }) as RequestHandler,

  refresh: (async (req, res) => {
    const token = req.cookies?.refreshToken ?? req.body?.refreshToken;
    const { accessToken, refreshToken, user } = await authService.refresh(token);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ accessToken, refreshToken, user });
  }) as RequestHandler,

  logout: (async (req, res) => {
    await authService.logout(req.cookies?.refreshToken ?? req.body?.refreshToken);
    clearAuthCookies(res);
    res.status(204).end();
  }) as RequestHandler,

  me: (async (req, res) => {
    const user = await authService.me(req.user!.id);
    res.json(user);
  }) as RequestHandler,
};
