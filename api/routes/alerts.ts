import { Router, type Request, type Response } from 'express';
import { createAlert, listAlertsByUser, removeAlert, updateAlert } from '../lib/data-store.js';
import { getAlertTrend, refreshAlertPrice, searchLocations } from '../lib/flight-service.js';
import type { AlertInput, TripScope } from '../../shared/types.js';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const userId = String(res.locals.authUser.id);
  const alerts = listAlertsByUser(userId);
  const alertsWithTrend = alerts.map((alert) => ({
    ...alert,
    trend: getAlertTrend(alert.id),
  }));

  res.status(200).json({
    success: true,
    data: alertsWithTrend,
  });
});

router.post('/', async (req: Request, res: Response) => {
  const userId = String(res.locals.authUser.id);
  const payload = req.body as Partial<AlertInput>;

  if (!payload.originCode || !payload.destinationCode || !payload.maxTargetPrice || !payload.scope) {
    res.status(400).json({
      success: false,
      error: 'Origem, destino, teto de preco e escopo sao obrigatorios.',
    });
    return;
  }

  const [origin] = await searchLocations(payload.originCode, payload.scope as TripScope);
  const [destination] = await searchLocations(payload.destinationCode, payload.scope as TripScope);

  const alert = createAlert(userId, {
    originCode: payload.originCode,
    destinationCode: payload.destinationCode,
    originLabel: payload.originLabel ?? origin?.label ?? payload.originCode,
    destinationLabel: payload.destinationLabel ?? destination?.label ?? payload.destinationCode,
    departureDate: payload.departureDate,
    maxTargetPrice: Number(payload.maxTargetPrice),
    scope: payload.scope,
    frequencyHours: Number(payload.frequencyHours ?? 6),
  });

  await refreshAlertPrice(alert);

  res.status(201).json({
    success: true,
    data: {
      ...alert,
      trend: getAlertTrend(alert.id),
    },
  });
});

router.patch('/:id', async (req: Request, res: Response) => {
  const userId = String(res.locals.authUser.id);
  const updated = updateAlert(userId, req.params.id, {
    frequencyHours: req.body.frequencyHours,
    isActive: req.body.isActive,
    maxTargetPrice: req.body.maxTargetPrice,
  });

  if (!updated) {
    res.status(404).json({
      success: false,
      error: 'Alerta nao encontrado.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      ...updated,
      trend: getAlertTrend(updated.id),
    },
  });
});

router.delete('/:id', async (req: Request, res: Response) => {
  const userId = String(res.locals.authUser.id);
  const removed = removeAlert(userId, req.params.id);

  if (!removed) {
    res.status(404).json({
      success: false,
      error: 'Alerta nao encontrado.',
    });
    return;
  }

  res.status(200).json({
    success: true,
  });
});

export default router;
