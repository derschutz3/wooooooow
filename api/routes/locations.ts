import { Router, type Request, type Response } from 'express';
import { searchLocations } from '../lib/flight-service.js';
import type { TripScope } from '../../shared/types.js';

const router = Router();

router.get('/search', async (req: Request, res: Response) => {
  const query = String(req.query.q ?? '');
  const scope = req.query.scope ? (String(req.query.scope) as TripScope) : undefined;
  const data = await searchLocations(query, scope);

  res.status(200).json({
    success: true,
    data,
  });
});

export default router;
