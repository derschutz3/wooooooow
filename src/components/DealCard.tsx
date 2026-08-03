import { ArrowRight, CalendarRange, Clock3, ExternalLink, PlaneTakeoff, TrendingDown } from 'lucide-react';
import type { DealCard as DealCardType } from '../../shared/types';
import { formatCurrency, formatDate, formatDuration } from '@/utils/formatters';

interface DealCardProps {
  deal: DealCardType;
  variant?: 'default' | 'preview';
  layout?: 'card' | 'row';
}

export function DealCard({ deal, variant = 'default', layout = 'card' }: DealCardProps) {
  const isPreview = variant === 'preview';
  const isRow = layout === 'row' && !isPreview;
  const routeLabel = `${deal.originCode} -> ${deal.destinationCode}`;
  const airlineLabel = deal.primaryAirlineName ?? deal.airlineCodes.join(' · ');

  if (isRow) {
    return (
      <article className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)] transition hover:border-[var(--ink)]">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.9fr_0.8fr_220px] lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                {deal.scope === 'national' ? 'Nacional' : 'Internacional'}
              </span>
              <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                {deal.hasStopovers ? 'Com conexoes' : 'Direto'}
              </span>
            </div>

            <div>
              <h3 className="font-display text-4xl leading-none">
                {deal.originCode} <ArrowRight className="mx-1 inline-flex" size={18} /> {deal.destinationCode}
              </h3>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {deal.originCity} para {deal.destinationCity}, {deal.destinationCountry}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Companhia</p>
              <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{airlineLabel}</p>
            </div>
            <div className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Datas</p>
              <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
                {formatDate(deal.departureDate)}
                {deal.returnDate ? ` - ${formatDate(deal.returnDate)}` : ''}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <Clock3 size={16} />
              <span>{formatDuration(deal.durationMinutes)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <PlaneTakeoff size={16} />
              <span>{routeLabel}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <TrendingDown size={16} />
              <span>{deal.savingsPercent}% abaixo da media</span>
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--line)] pt-4 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Tarifa</p>
              <p className="mt-2 font-display text-4xl">{formatCurrency(deal.priceTotal, deal.currency)}</p>
            </div>
            {deal.bookingUrl ? (
              <a
                href={deal.bookingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-4 py-3 text-sm font-medium text-[var(--paper)] transition hover:bg-[color:#1f456b]"
              >
                Continuar
                <ExternalLink size={16} />
              </a>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col justify-between border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)] transition hover:border-[var(--ink)]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[var(--line-strong)] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
              {deal.scope === 'national' ? 'Nacional' : 'Internacional'}
            </p>
            <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
              {deal.hasStopovers ? 'Com conexoes' : 'Direto'}
            </span>
            {isPreview ? (
              <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                Acesso completo no login
              </span>
            ) : null}
          </div>

          <div className="rounded-sm border border-[var(--line-strong)] bg-[var(--sky)] px-3 py-2 text-right">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Economia</p>
            <p className="font-display text-2xl">{deal.savingsPercent}%</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Rota</p>
            <h3 className="font-display text-3xl leading-none sm:text-[2rem]">
              {deal.originCode} <ArrowRight className="mx-1 inline-flex" size={18} /> {deal.destinationCode}
            </h3>
            <p className="text-sm text-[var(--muted)]">
              {deal.originCity} para {deal.destinationCity}, {deal.destinationCountry}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm text-[var(--muted)]">
            <div className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Faixa</p>
              <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{routeLabel}</p>
            </div>
            <div className="rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Companhia</p>
              <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{airlineLabel}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm text-[var(--muted)]">
            <div className="flex items-center gap-2 rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-2">
              <CalendarRange size={16} />
              <span>
                {formatDate(deal.departureDate)}
                {deal.returnDate ? ` - ${formatDate(deal.returnDate)}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-2">
              <Clock3 size={16} />
              <span>{formatDuration(deal.durationMinutes)}</span>
            </div>
            <div className="flex items-center gap-2 rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-2">
              <PlaneTakeoff size={16} />
              <span>{deal.hasStopovers ? 'Com conexoes' : 'Direto'}</span>
            </div>
            <div className="flex items-center gap-2 rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-2">
              <TrendingDown size={16} />
              <span>{airlineLabel}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4 border-t border-[var(--line-strong)] pt-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Preco</p>
          <p className="font-display text-4xl">{formatCurrency(deal.priceTotal, deal.currency)}</p>
        </div>
        <p className="text-right text-xs text-[var(--muted)]">{deal.departureDate}</p>
      </div>

      {deal.bookingUrl && !isPreview ? (
        <a
          href={deal.bookingUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-4 py-3 text-sm font-medium text-[var(--paper)] transition hover:bg-[color:#1f456b]"
        >
          Comprar na {deal.primaryAirlineName ?? 'companhia aerea'}
          <ExternalLink size={16} />
        </a>
      ) : null}

      {isPreview ? (
        <div className="mt-4 border border-dashed border-[var(--line-strong)] bg-[var(--panel)] px-4 py-3 text-xs text-[var(--muted)]">
          Entre para abrir a busca completa e salvar alertas por rota.
        </div>
      ) : null}
    </article>
  );
}
