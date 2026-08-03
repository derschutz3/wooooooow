import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, BadgeDollarSign, Plane } from 'lucide-react';
import type { FlightSearchQuery, LocationOption } from '../../shared/types';
import { DealCard } from '@/components/DealCard';
import { SearchForm } from '@/components/SearchForm';
import { useFlightSearch, useLocations } from '@/hooks/use-flight-data';
import { useFlightStore } from '@/store/use-flight-store';
import { formatCurrency } from '@/utils/formatters';

export default function SearchPage() {
  const { scope, searchDraft, setScope, updateDraft } = useFlightStore();
  const [submittedQuery, setSubmittedQuery] = useState<FlightSearchQuery | null>(searchDraft);
  const [destinationQuery, setDestinationQuery] = useState(searchDraft.destinationCode);
  const { data: locations = [] } = useLocations(scope);
  const { data: searchedDestinations = [], isFetching: isSearchingDestinations } = useLocations(scope, destinationQuery);
  const { data, isFetching } = useFlightSearch(submittedQuery);

  const originOptions = useMemo(() => locations.filter((location) => location.countryCode === 'BR'), [locations]);

  const defaultDestinationOptions = useMemo(() => {
    return locations.filter((location) => {
      if (scope === 'national') {
        return location.countryCode === 'BR' && location.code !== searchDraft.originCode;
      }

      return location.countryCode !== 'BR';
    });
  }, [locations, scope, searchDraft.originCode]);

  const destinationOptions = useMemo(() => {
    if (destinationQuery.trim().length >= 2) {
      return searchedDestinations.filter((location) => {
        if (scope === 'national') {
          return location.countryCode === 'BR' && location.code !== searchDraft.originCode;
        }

        return location.countryCode !== 'BR';
      });
    }

    return defaultDestinationOptions;
  }, [defaultDestinationOptions, destinationQuery, scope, searchDraft.originCode, searchedDestinations]);

  const stats = useMemo(() => {
    if (!data) {
      return null;
    }

    const bestPrice = data.offers[0]?.priceTotal ?? 0;

    return {
      bestPrice,
      averageReference: data.comparedAveragePrice,
      count: data.offers.length,
    };
  }, [data]);

  const selectedOrigin = useMemo(
    () => locations.find((location) => location.code === searchDraft.originCode),
    [locations, searchDraft.originCode],
  );

  const selectedDestination = useMemo(
    () => locations.find((location) => location.code === searchDraft.destinationCode) ?? destinationOptions.find((location) => location.code === searchDraft.destinationCode),
    [destinationOptions, locations, searchDraft.destinationCode],
  );

  const searchSummary = useMemo(() => {
    return {
      originLabel: selectedOrigin?.label ?? searchDraft.originCode,
      destinationLabel: selectedDestination?.label ?? (searchDraft.destinationCode || 'Destino pendente'),
      travelMode: searchDraft.nonStop ? 'Somente diretos' : 'Diretos e conexoes',
      cabinLabel:
        searchDraft.travelClass === 'BUSINESS'
          ? 'Executiva'
          : searchDraft.travelClass === 'PREMIUM_ECONOMY'
            ? 'Premium Economy'
            : 'Economica',
    };
  }, [searchDraft.destinationCode, searchDraft.nonStop, searchDraft.travelClass, searchDraft.originCode, selectedDestination, selectedOrigin]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!searchDraft.destinationCode) {
      return;
    }

    setSubmittedQuery({ ...searchDraft, scope });
  };

  useEffect(() => {
    const nextOrigin = originOptions[0]?.code ?? 'GRU';

    if (!originOptions.some((location) => location.code === searchDraft.originCode) && searchDraft.originCode !== nextOrigin) {
      updateDraft({ originCode: nextOrigin });
    }
  }, [originOptions, searchDraft.originCode, updateDraft]);

  useEffect(() => {
    const fallbackDestination = scope === 'national' ? 'REC' : 'LIS';
    const nextDestination = destinationOptions[0]?.code ?? fallbackDestination;

    if (
      destinationQuery.trim().length < 2 &&
      !destinationOptions.some((location) => location.code === searchDraft.destinationCode) &&
      searchDraft.destinationCode !== nextDestination
    ) {
      updateDraft({ destinationCode: nextDestination });
      const nextLocation = destinationOptions.find((location) => location.code === nextDestination);
      setDestinationQuery(nextLocation?.label ?? '');
    }
  }, [destinationOptions, scope, searchDraft.destinationCode, updateDraft]);

  return (
    <div className="space-y-6">
      <section className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Busca</p>
            <h1 className="font-display text-4xl leading-none md:text-5xl">
              Pesquise a sua próxima viagem com um fluxo inspirado em reserva aérea.
            </h1>
            <p className="max-w-2xl text-sm text-[var(--muted)]">
              Informe origem, destino e período da viagem para comparar as melhores tarifas monitoradas para a sua rota.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[420px] xl:max-w-[520px] xl:flex-1">
            <div className="border border-[var(--line-strong)] bg-[var(--sky)] px-4 py-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Rota</p>
              <p className="mt-2 font-display text-2xl">
                {searchDraft.originCode} <span className="mx-1">{'->'}</span> {searchDraft.destinationCode || '---'}
              </p>
              <p className="mt-2 text-sm text-[var(--muted)]">{selectedDestination ? searchSummary.destinationLabel : 'Selecione um destino para concluir a rota.'}</p>
            </div>

            <div className="border border-[var(--line-strong)] bg-[var(--paper)] px-4 py-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Detalhes da viagem</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em]">
                  {scope === 'national' ? 'Nacional' : 'Do Brasil para fora'}
                </span>
                <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                  {searchSummary.cabinLabel}
                </span>
                <span className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                  {searchSummary.travelMode}
                </span>
              </div>
              <p className="mt-3 text-sm text-[var(--muted)]">
                Origem atual: {searchSummary.originLabel}.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <SearchForm
          draft={{ ...searchDraft, scope }}
          originOptions={originOptions}
          destinationOptions={destinationOptions}
          scope={scope}
          destinationQuery={destinationQuery}
          busy={isFetching}
          searchDestinationsBusy={isSearchingDestinations}
          onScopeChange={(nextScope) => {
            setScope(nextScope);
            updateDraft({ scope: nextScope });
            setDestinationQuery('');
          }}
          onChange={(patch) => {
            updateDraft(patch);

            if (patch.originCode) {
              setDestinationQuery('');
            }
          }}
          onDestinationQueryChange={(value) => {
            setDestinationQuery(value);

            if (value.trim().length >= 2) {
              updateDraft({ destinationCode: '' });
            }
          }}
          onDestinationSelect={(code) => {
            updateDraft({ destinationCode: code });
            const nextLocation = destinationOptions.find((location) => location.code === code);
            if (nextLocation) {
              setDestinationQuery(nextLocation.label);
            }
          }}
          onSubmit={handleSubmit}
        />

        <aside className="space-y-4">
          <article className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Melhor tarifa</p>
            <h2 className="mt-2 font-display text-4xl">{stats ? formatCurrency(stats.bestPrice) : '--'}</h2>
            <p className="mt-3 text-sm text-[var(--muted)]">Menor preco encontrado para a combinacao de filtros aplicada.</p>
            <div className="mt-5 space-y-2 border-t border-[var(--line-strong)] pt-4 text-sm text-[var(--muted)]">
              <div className="flex items-start justify-between gap-3">
                <span>Destino confirmado</span>
                <span className="max-w-[160px] text-right font-semibold text-[var(--ink)]">
                  {selectedDestination ? selectedDestination.city : 'Pendente'}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span>Faixa consultada</span>
                <span className="max-w-[160px] text-right font-semibold text-[var(--ink)]">
                  {searchDraft.departureDate}
                  {searchDraft.returnDate ? ` ate ${searchDraft.returnDate}` : ''}
                </span>
              </div>
            </div>
          </article>

          <article className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
            <div className="flex items-center gap-3">
              <BadgeDollarSign size={18} />
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Comparativo</p>
            </div>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Media recente estimada: {stats ? formatCurrency(stats.averageReference) : '--'}.
            </p>
            <p className="mt-2 text-xs tracking-[0.02em] text-[var(--muted)]">
              {stats && stats.bestPrice > 0 && stats.averageReference > 0
                ? `${Math.max(0, Math.round(((stats.averageReference - stats.bestPrice) / stats.averageReference) * 100))}% abaixo da referencia.`
                : 'Execute uma consulta para medir o descolamento.'}
            </p>
          </article>

          <article className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
            <div className="flex items-center gap-3">
              <ArrowDownWideNarrow size={18} />
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Disponibilidade</p>
            </div>
            <p className="mt-3 text-sm text-[var(--muted)]">{stats ? `${stats.count} ofertas normalizadas.` : 'Sem consulta executada.'}</p>
            <p className="mt-3 text-sm text-[var(--muted)]">{searchSummary.travelMode}.</p>
          </article>
        </aside>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)] lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Voos disponiveis</p>
            <h2 className="font-display text-4xl">Tarifas para a rota selecionada</h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
              Compare companhia, duração e preço antes de seguir para a compra.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <p className="inline-flex items-center gap-2 rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-2 text-sm text-[var(--muted)]">
              <Plane size={16} />
              {selectedDestination ? `${selectedDestination.code} selecionado` : 'Escolha um destino'}
            </p>
            <p className="inline-flex items-center gap-2 rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-2 text-sm text-[var(--muted)]">
              {searchDraft.returnDate ? 'Ida e volta' : 'Somente ida'}
            </p>
          </div>
        </div>

        {isFetching ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-[220px] animate-pulse border border-[var(--line-strong)] bg-[var(--paper)] shadow-[0_10px_28px_var(--shadow-soft)]" />
            ))}
          </div>
        ) : null}

        {!isFetching && data?.offers.length ? (
          <div className="space-y-4">
            {data.offers.map((deal) => (
              <DealCard key={deal.id} deal={deal} layout="row" />
            ))}
          </div>
        ) : null}

        {!isFetching && !data?.offers.length ? (
          <div className="border border-dashed border-[var(--line-strong)] bg-[var(--paper)] p-6 text-sm text-[var(--muted)]">
            Nenhuma oferta encontrada para os filtros atuais. Tente ampliar datas, remover voo direto ou aumentar o teto de preco.
          </div>
        ) : null}
      </section>
    </div>
  );
}
