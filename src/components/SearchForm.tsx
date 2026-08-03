import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, ReactNode } from 'react';
import type { FlightSearchQuery, LocationOption, TripScope } from '../../shared/types';

function normalizeSearchTerm(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getSearchTokens(value: string) {
  return normalizeSearchTerm(value)
    .split(/[\s,/()-]+/)
    .filter(Boolean);
}

function startsWithSearchTerm(location: LocationOption, query: string) {
  const normalizedQuery = normalizeSearchTerm(query);

  if (!normalizedQuery) {
    return false;
  }

  const fields = [location.code, location.city, location.country, location.label].map(normalizeSearchTerm);

  return fields.some((field) => field.startsWith(normalizedQuery) || field.split(/[\s,/()-]+/).some((word) => word.startsWith(normalizedQuery)));
}

function isExactSearchTerm(location: LocationOption, query: string) {
  const normalizedQuery = normalizeSearchTerm(query);

  if (!normalizedQuery) {
    return false;
  }

  return [location.code, location.city, location.country, location.label]
    .map(normalizeSearchTerm)
    .some((field) => field === normalizedQuery);
}

function coversAllSearchTokens(location: LocationOption, query: string) {
  const tokens = getSearchTokens(query);

  if (tokens.length < 2) {
    return false;
  }

  const haystack = [location.code, location.city, location.country, location.label]
    .map(normalizeSearchTerm)
    .join(' ');

  return tokens.every((token) => haystack.includes(token));
}

function groupDestinationOptions(destinationOptions: LocationOption[], query: string) {
  if (destinationOptions.length === 0) {
    return [];
  }

  if (normalizeSearchTerm(query).length < 2) {
    return [{ label: 'Sugestoes iniciais', options: destinationOptions }];
  }

  const groups = [
    {
      label: 'Correspondencia exata',
      options: destinationOptions.filter((location) => isExactSearchTerm(location, query)),
    },
    {
      label: 'Correspondencia forte',
      options: destinationOptions.filter(
        (location) => !isExactSearchTerm(location, query) && (startsWithSearchTerm(location, query) || coversAllSearchTokens(location, query)),
      ),
    },
    {
      label: 'Outras sugestoes',
      options: destinationOptions.filter(
        (location) =>
          !isExactSearchTerm(location, query) &&
          !startsWithSearchTerm(location, query) &&
          !coversAllSearchTokens(location, query),
      ),
    },
  ];

  return groups.filter((group) => group.options.length > 0);
}

function renderHighlightedText(text: string, query: string): ReactNode {
  const normalizedQuery = normalizeSearchTerm(query);

  if (!normalizedQuery) {
    return text;
  }

  const normalizedText = normalizeSearchTerm(text);
  const matchIndex = normalizedText.indexOf(normalizedQuery);

  if (matchIndex === -1) {
    return text;
  }

  const before = text.slice(0, matchIndex);
  const match = text.slice(matchIndex, matchIndex + query.trim().length);
  const after = text.slice(matchIndex + query.trim().length);

  return (
    <>
      {before}
      <span className="bg-[var(--lime)] px-1 text-[var(--ink)]">{match}</span>
      {after}
    </>
  );
}

interface SearchFormProps {
  draft: FlightSearchQuery;
  originOptions: LocationOption[];
  destinationOptions: LocationOption[];
  scope: TripScope;
  destinationQuery: string;
  busy?: boolean;
  searchDestinationsBusy?: boolean;
  onScopeChange: (scope: TripScope) => void;
  onChange: (patch: Partial<FlightSearchQuery>) => void;
  onDestinationQueryChange: (value: string) => void;
  onDestinationSelect: (code: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function SearchForm({
  draft,
  originOptions,
  destinationOptions,
  scope,
  destinationQuery,
  busy,
  searchDestinationsBusy,
  onScopeChange,
  onChange,
  onDestinationQueryChange,
  onDestinationSelect,
  onSubmit,
}: SearchFormProps) {
  const isOneWay = !draft.returnDate;
  const hasSelectedDestination = destinationOptions.some((location) => location.code === draft.destinationCode);
  const selectedDestination = destinationOptions.find((location) => location.code === draft.destinationCode);
  const isTypingDestination = destinationQuery.trim().length >= 2 && !hasSelectedDestination;
  const groupedDestinationOptions = groupDestinationOptions(destinationOptions, destinationQuery);
  const flattenedDestinationOptions = useMemo(
    () => groupedDestinationOptions.flatMap((group) => group.options),
    [groupedDestinationOptions],
  );
  const [activeOptionIndex, setActiveOptionIndex] = useState(-1);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeOption = activeOptionIndex >= 0 ? flattenedDestinationOptions[activeOptionIndex] : null;

  useEffect(() => {
    if (flattenedDestinationOptions.length === 0) {
      setActiveOptionIndex(-1);
      return;
    }

    if (selectedDestination) {
      const selectedIndex = flattenedDestinationOptions.findIndex((location) => location.code === selectedDestination.code);
      setActiveOptionIndex(selectedIndex >= 0 ? selectedIndex : 0);
      return;
    }

    setActiveOptionIndex((currentIndex) => {
      if (currentIndex >= 0 && currentIndex < flattenedDestinationOptions.length) {
        return currentIndex;
      }

      return 0;
    });
  }, [flattenedDestinationOptions, selectedDestination]);

  useEffect(() => {
    if (!activeOption) {
      return;
    }

    optionRefs.current[activeOption.code]?.scrollIntoView({
      block: 'nearest',
    });
  }, [activeOption]);

  const handleDestinationKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (flattenedDestinationOptions.length === 0) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveOptionIndex((currentIndex) => (currentIndex + 1) % flattenedDestinationOptions.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveOptionIndex((currentIndex) => (currentIndex <= 0 ? flattenedDestinationOptions.length - 1 : currentIndex - 1));
      return;
    }

    if (event.key === 'Enter' && !hasSelectedDestination) {
      const nextOption = flattenedDestinationOptions[activeOptionIndex >= 0 ? activeOptionIndex : 0];

      if (nextOption) {
        event.preventDefault();
        onDestinationSelect(nextOption.code);
      }
      return;
    }

    if (event.key === 'Tab' && !hasSelectedDestination) {
      const nextOption = flattenedDestinationOptions[activeOptionIndex >= 0 ? activeOptionIndex : 0];

      if (nextOption) {
        event.preventDefault();
        onDestinationSelect(nextOption.code);
      }
      return;
    }

    if (event.key === 'Escape') {
      setActiveOptionIndex(-1);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5 border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Reserva</p>
        <h1 className="font-display text-4xl leading-none">Escolha origem, destino e datas para pesquisar as tarifas monitoradas.</h1>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-wrap gap-2 rounded-sm bg-[var(--panel)] p-1">
          {([
            { key: 'roundtrip', label: 'Ida e volta' },
            { key: 'oneway', label: 'Somente ida' },
          ] as const).map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => {
                if (option.key === 'oneway') {
                  onChange({ returnDate: undefined });
                } else if (!draft.returnDate) {
                  onChange({ returnDate: draft.departureDate });
                }
              }}
              className={`rounded-sm border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition ${
                (option.key === 'oneway' ? isOneWay : !isOneWay)
                  ? 'border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]'
                  : 'border-transparent bg-transparent text-[var(--muted)] hover:border-[var(--line-strong)] hover:bg-[var(--paper)] hover:text-[var(--ink)]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 rounded-sm bg-[var(--panel)] p-1">
          {(['national', 'international'] as TripScope[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onScopeChange(option)}
              className={`rounded-sm border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition ${
                scope === option
                  ? 'border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]'
                  : 'border-transparent bg-transparent text-[var(--muted)] hover:border-[var(--line-strong)] hover:bg-[var(--paper)] hover:text-[var(--ink)]'
              }`}
            >
              {option === 'national' ? 'Nacional' : 'Do Brasil para fora'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Origem</span>
          <select
            name="originCode"
            value={draft.originCode}
            onChange={(event) => onChange({ originCode: event.target.value })}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          >
            {originOptions.map((location) => (
              <option key={location.code} value={location.code}>
                {location.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Destino</span>
          <input
            name="destinationQuery"
            type="text"
            value={destinationQuery}
            onChange={(event) => onDestinationQueryChange(event.target.value)}
            onKeyDown={handleDestinationKeyDown}
            placeholder={scope === 'international' ? 'Digite Santiago, Lisboa, Miami…' : 'Digite Recife, Curitiba, Manaus…'}
            autoComplete="off"
            aria-describedby="destination-help"
            aria-controls="destination-suggestions"
            aria-expanded={groupedDestinationOptions.length > 0}
            aria-activedescendant={activeOption ? `destination-option-${activeOption.code}` : undefined}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          />
          <div
            id="destination-suggestions"
            role="listbox"
            aria-label="Destinos encontrados"
            className="mt-2 space-y-2"
          >
            {groupedDestinationOptions.length > 0 ? (
              <div className="max-h-72 overflow-y-auto rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] p-2 shadow-[0_8px_24px_var(--shadow-soft)]">
                {groupedDestinationOptions.map((group) => (
                  <div key={group.label} className="border-b border-dashed border-[var(--line)] py-2 last:border-b-0">
                    <p className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{group.label}</p>
                    <div className="space-y-1">
                      {group.options.map((location) => {
                        const optionIndex = flattenedDestinationOptions.findIndex((item) => item.code === location.code);
                        const isActive = optionIndex === activeOptionIndex;
                        const isSelected = location.code === draft.destinationCode;

                        return (
                          <button
                            key={location.code}
                            type="button"
                            id={`destination-option-${location.code}`}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => onDestinationSelect(location.code)}
                            onMouseEnter={() => setActiveOptionIndex(optionIndex)}
                            ref={(element) => {
                              optionRefs.current[location.code] = element;
                            }}
                            className={`flex w-full items-start justify-between gap-3 border px-3 py-3 text-left transition ${
                              isSelected
                                ? 'border-[var(--ink)] bg-[var(--sky)]'
                                : isActive
                                  ? 'border-[var(--ink)] bg-[var(--sky)]'
                                  : 'border-transparent bg-transparent hover:border-[var(--line-strong)] hover:bg-[var(--panel)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{location.code}</span>
                                <span className="text-sm font-semibold text-[var(--ink)]">{renderHighlightedText(location.city, destinationQuery)}</span>
                              </div>
                              <p className="mt-1 text-xs text-[var(--muted)]">{renderHighlightedText(location.country, destinationQuery)}</p>
                            </div>
                            <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                              {isSelected ? 'Selecionado' : isActive ? 'Enter' : 'Escolher'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-sm border border-dashed border-[var(--line-strong)] bg-[var(--panel)] px-3 py-3 text-xs text-[var(--muted)]">
                {destinationQuery.trim().length < 2
                  ? 'Digite pelo menos 2 letras para abrir sugestoes mais precisas.'
                  : searchDestinationsBusy
                    ? 'Buscando destinos…'
                    : 'Nenhum destino encontrado para essa busca.'}
              </div>
            )}
          </div>
          <p id="destination-help" aria-live="polite" className="text-xs text-[var(--muted)]">
            {selectedDestination
              ? `Destino confirmado: ${selectedDestination.label}.`
              : isTypingDestination
                ? 'Use as setas, Enter ou Tab para confirmar a sugestao destacada.'
                : scope === 'international'
                  ? 'Busca mundial por cidades e aeroportos para viagens saindo do Brasil.'
                  : 'Busca nacional por cidades e aeroportos dentro do Brasil.'}
          </p>
        </label>

        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Data de ida</span>
          <input
            name="departureDate"
            type="date"
            value={draft.departureDate}
            onChange={(event) => onChange({ departureDate: event.target.value })}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          />
        </label>

        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Data de volta</span>
          <input
            name="returnDate"
            type="date"
            value={draft.returnDate ?? ''}
            onChange={(event) => onChange({ returnDate: event.target.value || undefined })}
            disabled={isOneWay}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Passageiros</span>
          <input
            name="adults"
            type="number"
            min={1}
            max={6}
            value={draft.adults}
            onChange={(event) => onChange({ adults: Number(event.target.value) })}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          />
        </label>

        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Classe</span>
          <select
            name="travelClass"
            value={draft.travelClass}
            onChange={(event) => onChange({ travelClass: event.target.value as FlightSearchQuery['travelClass'] })}
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          >
            <option value="ECONOMY">Economica</option>
            <option value="PREMIUM_ECONOMY">Premium Economy</option>
            <option value="BUSINESS">Executiva</option>
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Preco maximo</span>
          <input
            name="maxPrice"
            type="number"
            min={0}
            value={draft.maxPrice ?? ''}
            onChange={(event) => onChange({ maxPrice: event.target.value ? Number(event.target.value) : undefined })}
            placeholder="Opcional"
            autoComplete="off"
            className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 text-sm transition focus:border-[var(--ink)]"
          />
        </label>

        <label className="flex items-end gap-3 rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-4 py-3">
          <input
            type="checkbox"
            checked={draft.nonStop ?? false}
            onChange={(event) => onChange({ nonStop: event.target.checked })}
            className="h-4 w-4 accent-[var(--ink)]"
          />
          <span className="pb-0.5 text-sm font-medium">Somente voos diretos</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={busy || !draft.destinationCode}
        className="rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-5 py-3 text-sm font-medium text-[var(--paper)] transition hover:bg-[color:#1f456b] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {busy ? 'Atualizando ofertas…' : !draft.destinationCode ? 'Selecione um destino' : 'Buscar promocoes'}
      </button>
    </form>
  );
}
