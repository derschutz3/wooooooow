import { useMemo } from 'react';
import { BellRing, Clock3, Radar } from 'lucide-react';
import { AlertsBoard } from '@/components/AlertsBoard';
import { useAlerts, useCreateAlert, useDeleteAlert, useLocations, useUpdateAlert } from '@/hooks/use-flight-data';

export default function AlertsPage() {
  const { data: alerts = [] } = useAlerts();
  const { data: locations = [] } = useLocations();
  const createMutation = useCreateAlert();
  const updateMutation = useUpdateAlert();
  const deleteMutation = useDeleteAlert();

  const activeCount = useMemo(() => alerts.filter((alert) => alert.isActive).length, [alerts]);
  const lastReadCount = useMemo(() => alerts.filter((alert) => alert.lastCheckedAt).length, [alerts]);
  const internationalCount = useMemo(() => alerts.filter((alert) => alert.scope === 'international').length, [alerts]);

  return (
    <div className="space-y-6">
      <section className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_8px_24px_var(--shadow-soft)]">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Acompanhar tarifa</p>
            <h1 className="font-display text-4xl leading-none md:text-5xl">
              Salve rotas importantes e acompanhe quando a tarifa entrar na faixa esperada.
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[var(--muted)]">
              Defina um valor de referencia para cada trajeto e consulte a evolucao do preco sem precisar refazer a pesquisa toda vez.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[420px] xl:max-w-[540px] xl:flex-1">
            <div className="border border-[var(--line-strong)] bg-[var(--paper)] px-4 py-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Alertas ativos</p>
              <p className="mt-2 font-display text-2xl">{String(activeCount).padStart(2, '0')} rotas</p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {alerts.length > 0 ? `${String(lastReadCount).padStart(2, '0')} rotas ja receberam leitura.` : 'Crie o primeiro acompanhamento para iniciar o monitoramento.'}
              </p>
            </div>

            <div className="border border-[var(--line-strong)] bg-[var(--panel)] px-4 py-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Cobertura</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em]">
                  {String(alerts.length).padStart(2, '0')} rotas
                </span>
                <span className="border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                  {String(internationalCount).padStart(2, '0')} internacionais
                </span>
              </div>
              <p className="mt-3 text-sm text-[var(--muted)]">Use rotas nacionais ou saídas internacionais a partir do Brasil.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: BellRing, label: 'Rotas acompanhadas', value: String(activeCount).padStart(2, '0') },
          { icon: Clock3, label: 'Leituras recentes', value: String(lastReadCount).padStart(2, '0') },
          { icon: Radar, label: 'Rotas salvas', value: String(alerts.length).padStart(2, '0') },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <article key={item.label} className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_8px_24px_var(--shadow-soft)]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">{item.label}</p>
                <Icon size={18} />
              </div>
              <p className="mt-3 font-display text-4xl">{item.value}</p>
            </article>
          );
        })}
      </section>

      <AlertsBoard
        alerts={alerts}
        locations={locations}
        createBusy={createMutation.isPending}
        updateBusy={updateMutation.isPending}
        deleteBusy={deleteMutation.isPending}
        onCreate={(payload) => createMutation.mutate(payload)}
        onToggle={(alertId, isActive) => updateMutation.mutate({ alertId, payload: { isActive } })}
        onDelete={(alertId) => deleteMutation.mutate(alertId)}
      />
    </div>
  );
}
