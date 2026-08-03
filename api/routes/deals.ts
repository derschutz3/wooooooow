import { Router, type Request, type Response } from 'express';
import { getTrendingDeals } from '../lib/flight-service.js';

const router = Router();

router.get('/trending', async (_req: Request, res: Response) => {
  const deals = await getTrendingDeals();
  res.status(200).json({
    success: true,
    data: deals,
  });
});

export default router;
