import { Router, type Request, type Response } from 'express';
import {
  buildClearSessionCookie,
  createAuthenticatedSession,
  getAuthenticatedUserByToken,
  loginUser,
  registerUser,
  revokeAuthenticatedSession,
} from '../lib/auth-service.js';

const router = Router();

router.get('/me', (req: Request, res: Response) => {
  const user = getAuthenticatedUserByToken(res.locals.authToken ?? null);

  if (!user) {
    res.status(401).json({
      success: false,
      error: 'Sessao nao encontrada.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: user,
  });
});

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = registerUser({
      email: String(req.body.email ?? ''),
      name: String(req.body.name ?? ''),
      password: String(req.body.password ?? ''),
    });

    const session = createAuthenticatedSession(user.id);
    res.setHeader('Set-Cookie', session.cookie);

    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Nao foi possivel criar a conta.',
    });
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = loginUser({
      email: String(req.body.email ?? ''),
      password: String(req.body.password ?? ''),
    });

    const session = createAuthenticatedSession(user.id);
    res.setHeader('Set-Cookie', session.cookie);

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      error: error instanceof Error ? error.message : 'Nao foi possivel entrar.',
    });
  }
});

router.post('/logout', async (_req: Request, res: Response): Promise<void> => {
  revokeAuthenticatedSession(res.locals.authToken ?? null);
  res.setHeader('Set-Cookie', buildClearSessionCookie());

  res.status(200).json({
    success: true,
  });
});

export default router;
