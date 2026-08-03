import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import alertsRoutes from './routes/alerts.js';
import authRoutes from './routes/auth.js';
import dealsRoutes from './routes/deals.js';
import flightsRoutes from './routes/flights.js';
import locationsRoutes from './routes/locations.js';
import { attachAuthUser, requireAuth } from './middleware/auth.js';

dotenv.config();

const app: express.Application = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(attachAuthUser);

app.use('/api/auth', authRoutes);
app.use('/api/deals', dealsRoutes);
app.use('/api/flights', flightsRoutes);
app.use('/api/locations', locationsRoutes);
app.use('/api/alerts', requireAuth, alertsRoutes);

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'flight-watch-api-ok',
  });
});

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: error.message || 'Erro interno do servidor',
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint nao encontrado',
  });
});

export default app;
