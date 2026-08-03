import { useEffect, useMemo, useState } from 'react';
import type { AlertInput, LocationOption } from '../../shared/types';
import type { AlertWithTrend } from '@/lib/api';
import { useLocations } from '@/hooks/use-flight-data';
import { formatCurrency } from '@/utils/formatters';

interface AlertsBoardProps {
  alerts: AlertWithTrend[];
  locations: LocationOption[];
  createBusy?: boolean;
  updateBusy?: boolean;
  deleteBusy?: boolean;
  onCreate: (payload: AlertInput) => void;
  onToggle: (alertId: string, isActive: boolean) => void;
  onDelete: (alertId: string) => void;
}

export function AlertsBoard({
  alerts,
  locations,
  createBusy,
  updateBusy,
  deleteBusy,
  onCreate,
  onToggle,
  onDelete,
}: AlertsBoardProps) {
  const [scope, setScope] = useState<AlertInput['scope']>('international');
  const [originCode, setOriginCode] = useState('GRU');
  const [destinationCode, setDestinationCode] = useState('LIS');
  const [destinationQuery, setDestinationQuery] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [maxTargetPrice, setMaxTargetPrice] = useState(1900);
  const [frequencyHours, setFrequencyHours] = useState(6);
  const [formError, setFormError] = useState('');

  const originOptions = useMemo(() => locations.filter((location) => location.countryCode === 'BR'), [locations]);

  const { data: searchedDestinations = [], isFetching: isSearchingDestinations } = useLocations(
    scope,
    destinationQuery,
  );

  const defaultDestinationOptions = useMemo(() => {
    return locations.filter((location) => {
      if (scope === 'national') {
        return location.countryCode === 'BR' && location.code !== originCode;
      }

      return location.countryCode !== 'BR';
    });
  }, [locations, originCode, scope]);

  const destinationOptions = useMemo(() => {
    if (scope === 'international' && destinationQuery.trim().length >= 2) {
      return searchedDestinations.filter((location) => location.countryCode !== 'BR');
    }

    if (scope === 'national' && destinationQuery.trim().length >= 2) {
      return searchedDestinations.filter((location) => location.countryCode === 'BR' && location.code !== originCode);
    }

    return defaultDestinationOptions;
  }, [defaultDestinationOptions, destinationQuery, originCode, scope, searchedDestinations]);

  const originLocation = originOptions.find((location) => location.code === originCode);
  const destinationLocation = destinationOptions.find((location) => location.code === destinationCode);

  useEffect(() => {
    const nextOrigin = originOptions[0]?.code ?? 'GRU';
    if (!originOptions.some((location) => location.code === originCode)) {
      setOriginCode(nextOrigin);
    }
  }, [originCode, originOptions]);

  useEffect(() => {
    const fallbackDestination = scope === 'national' ? 'REC' : 'LIS';
    const nextDestination = destinationOptions[0]?.code ?? fallbackDestination;

    if (!destinationOptions.some((location) => location.code === destinationCode)) {
      setDestinationCode(nextDestination);
    }
  }, [destinationCode, destinationOptions, scope]);

  useEffect(() => {
    if (scope === 'international' && destinationQuery.trim().length === 0) {
      setDestinationQuery(destinationLocation?.label ?? '');
    }
  }, [destinationLocation?.label, destinationQuery, scope]);

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <form
        className="space-y-4 border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]"
        onSubmit={(event) => {
          event.preventDefault();
          setFormError('');

          if (!destinationLocation) {
            setFormError('Escolha um destino valido na lista retornada pela busca.');
            return;
          }

          onCreate({
            originCode,
            destinationCode,
            originLabel: originLocation?.label ?? originCode,
            destinationLabel: destinationLocation?.label ?? destinationCode,
            departureDate: departureDate || undefined,
            maxTargetPrice,
            scope,
            frequencyHours,
          });
          setFormError('');
          setDepartureDate('');
        }}
      >
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Nova tarifa acompanhada</p>
          <h2 className="mt-1 font-display text-3xl leading-none">Salvar rota</h2>
          <p className="mt-3 text-sm text-[var(--muted)]">
            Escolha a rota, defina o valor ideal e acompanhe quando a tarifa se aproximar da faixa desejada.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="border border-[var(--line-strong)] bg-[var(--sky)] px-4 py-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Rota selecionada</p>
            <p className="mt-2 font-display text-2xl">
              {originCode} <span className="mx-1">{'->'}</span> {destinationCode || '---'}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {destinationLocation ? destinationLocation.label : 'Selecione um destino valido para ativar o alerta.'}
            </p>
          </div>

          <div className="border border-[var(--line-strong)] bg-[var(--panel)] px-4 py-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Preferencias</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em]">
                {scope === 'national' ? 'Nacional' : 'Do Brasil para fora'}
              </span>
              <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                {frequencyHours}h
              </span>
              <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                meta {formatCurrency(maxTargetPrice)}
              </span>
            </div>
          </div>
        </div>


        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Escopo</span>
          <select
            name="scope"
            value={scope}
            onChange={(event) => setScope(event.target.value as AlertInput['scope'])}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
          >
            <option value="national">Nacional</option>
            <option value="international">Do Brasil para fora</option>
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Origem</span>
          <select
            name="originCode"
            value={originCode}
            onChange={(event) => setOriginCode(event.target.value)}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
          >
            {originOptions.map((location) => (
              <option key={location.code} value={location.code}>
                {location.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Destino</span>
          <input
            type="text"
            value={destinationQuery}
            onChange={(event) => setDestinationQuery(event.target.value)}
            placeholder={scope === 'international' ? 'Digite Tokyo, Paris, Roma, Dubai...' : 'Digite Belem, Curitiba, Manaus...'}
            className="mb-2 w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
          />
          <select
            name="destinationCode"
            value={destinationCode}
            onChange={(event) => {
              const nextCode = event.target.value;
              setDestinationCode(nextCode);
              const nextLocation = destinationOptions.find((location) => location.code === nextCode);
              if (nextLocation) {
                setDestinationQuery(nextLocation.label);
              }
            }}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
            disabled={destinationOptions.length === 0}
          >
            {destinationOptions.length === 0 ? (
              <option value="">
                {destinationQuery.trim().length < 2
                  ? 'Digite pelo menos 2 letras para buscar'
                  : isSearchingDestinations
                    ? 'Buscando destinos…'
                    : 'Nenhum destino encontrado'}
              </option>
            ) : null}
            {destinationOptions.map((location) => (
              <option key={location.code} value={location.code}>
                {location.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-[var(--muted)]">
            {scope === 'international'
              ? 'Busca mundial por cidades e aeroportos para rotas saindo do Brasil.'
              : 'Busca nacional para cidades e aeroportos dentro do Brasil.'}
          </p>
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Data de ida</span>
          <input
            name="departureDate"
            type="date"
            value={departureDate}
            onChange={(event) => setDepartureDate(event.target.value)}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Valor ideal</span>
          <input
            name="maxTargetPrice"
            type="number"
            min={0}
            value={maxTargetPrice}
            onChange={(event) => setMaxTargetPrice(Number(event.target.value))}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Frequencia</span>
          <select
            name="frequencyHours"
            value={frequencyHours}
            onChange={(event) => setFrequencyHours(Number(event.target.value))}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
          >
            <option value={3}>A cada 3 horas</option>
            <option value={6}>A cada 6 horas</option>
            <option value={12}>A cada 12 horas</option>
            <option value={24}>Uma vez por dia</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={createBusy}
          className="w-full rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-4 py-3 text-sm font-medium text-[var(--paper)] transition hover:bg-[color:#1f456b] disabled:opacity-70"
        >
          {createBusy ? 'Salvando…' : 'Salvar rota'}
        </button>

        {formError ? <p className="text-sm font-semibold text-red-700">{formError}</p> : null}
      </form>

      <div className="space-y-4">
        {alerts.map((alert) => (
          <article key={alert.id} className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
            <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr_220px] lg:items-start">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{alert.scope === 'national' ? 'Nacional' : 'Internacional'}</p>
                  <span
                    className={`rounded-sm border px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] ${
                      alert.isActive
                        ? 'border-[var(--line-strong)] bg-[var(--sky)] text-[var(--ink)]'
                        : 'border-[var(--line-strong)] bg-[var(--panel)] text-[var(--muted)]'
                    }`}
                  >
                    {alert.isActive ? 'Ativo' : 'Pausado'}
                  </span>
                </div>
                <h3 className="font-display text-3xl leading-none">
                  {alert.originCode} <span className="mx-1">{'->'}</span> {alert.destinationCode}
                </h3>
                <p className="text-sm text-[var(--muted)]">
                  {alert.originLabel} → {alert.destinationLabel}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  Meta {formatCurrency(alert.maxTargetPrice)} · ultima leitura {alert.lastLowestPrice ? formatCurrency(alert.lastLowestPrice) : 'ainda sem leitura'}
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-sm text-[var(--muted)]">
                  {alert.isActive ? 'Acompanhando tarifa' : 'Acompanhamento pausado'} · leitura a cada {alert.frequencyHours}h
                </div>
                <div className="rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-sm text-[var(--muted)]">
                  Historico recente: {alert.trend.slice(0, 4).map((item) => formatCurrency(item.lowestPrice, item.currency)).join(' · ') || 'aguardando leituras'}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 lg:justify-end">
                <button
                  type="button"
                  disabled={updateBusy}
                  onClick={() => onToggle(alert.id, !alert.isActive)}
                  className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition hover:border-[var(--ink)]"
                >
                  {alert.isActive ? 'Pausar' : 'Reativar'}
                </button>
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => onDelete(alert.id)}
                  className="rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--paper)] transition hover:bg-[color:#1f456b]"
                >
                  Remover
                </button>
              </div>
            </div>
          </article>
        ))}

        {alerts.length === 0 ? (
          <div className="border border-dashed border-[var(--line-strong)] bg-[var(--paper)] p-6 text-sm text-[var(--muted)]">
            Nenhuma rota acompanhada ainda. Salve um trajeto para consultar a evolucao da tarifa.
          </div>
        ) : null}
      </div>
    </div>
  );
}
