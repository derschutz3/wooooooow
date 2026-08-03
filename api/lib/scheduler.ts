import cron from 'node-cron';
import { listAllAlerts } from './data-store.js';
import { refreshAlertPrice } from './flight-service.js';

let schedulerStarted = false;

export function startScheduler() {
  if (schedulerStarted) {
    return;
  }

  schedulerStarted = true;

  cron.schedule('0 * * * *', async () => {
    const activeAlerts = listAllAlerts().filter((alert) => alert.isActive);

    for (const alert of activeAlerts) {
      try {
        await refreshAlertPrice(alert);
      } catch (error) {
        console.error('Falha ao atualizar alerta', alert.id, error);
      }
    }
  });
}
