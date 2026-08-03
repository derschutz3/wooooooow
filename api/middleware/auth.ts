import type { NextFunction, Request, Response } from 'express';
import { extractSessionToken, getAuthenticatedUserByToken } from '../lib/auth-service.js';

export function attachAuthUser(req: Request, res: Response, next: NextFunction) {
  const token = extractSessionToken(req.headers.cookie);
  const user = getAuthenticatedUserByToken(token);
  res.locals.authUser = user;
  res.locals.authToken = token;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractSessionToken(req.headers.cookie);
  const user = getAuthenticatedUserByToken(token);

  if (!user) {
    res.status(401).json({
      success: false,
      error: 'Voce precisa entrar para acessar este recurso.',
    });
    return;
  }

  res.locals.authUser = user;
  res.locals.authToken = token;
  next();
}
