import { Router, type Request, type Response } from 'express';
import { searchFlights } from '../lib/flight-service.js';
import type { FlightSearchQuery, TripScope } from '../../shared/types.js';

const router = Router();

router.get('/search', async (req: Request, res: Response) => {
  const originCode = String(req.query.originCode ?? '').trim().toUpperCase();
  const destinationCode = String(req.query.destinationCode ?? '').trim().toUpperCase();
  const departureDate = String(req.query.departureDate ?? '').trim();
  const returnDate = String(req.query.returnDate ?? '').trim();
  const scope = String(req.query.scope ?? 'national') as TripScope;

  if (!originCode || !destinationCode || !departureDate) {
    res.status(400).json({
      success: false,
      error: 'Origem, destino e data de ida sao obrigatorios.',
    });
    return;
  }

  const query: FlightSearchQuery = {
    originCode,
    destinationCode,
    departureDate,
    returnDate: returnDate || undefined,
    adults: Number(req.query.adults ?? 1),
    travelClass: (req.query.travelClass as FlightSearchQuery['travelClass']) ?? 'ECONOMY',
    nonStop: req.query.nonStop === 'true',
    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
    scope,
  };

  const data = await searchFlights(query);

  res.status(200).json({
    success: true,
    data,
  });
});

export default router;
