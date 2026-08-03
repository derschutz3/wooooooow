import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { ArrowRight, BellRing, Globe2, LockKeyhole, Radar, Search, ShieldCheck } from 'lucide-react';
import { DealCard } from '@/components/DealCard';
import { useAuth } from '@/auth/AuthProvider';
import { useTrendingDeals } from '@/hooks/use-flight-data';
import { formatCurrency, formatTrend } from '@/utils/formatters';

export default function Home() {
  const { data, isLoading } = useTrendingDeals();
  const { user } = useAuth();
  const heroImageUrl =
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=luxury%20airline%20website%20hero%20banner%2C%20premium%20commercial%20aviation%20scene%2C%20modern%20passenger%20aircraft%20at%20sunrise%20on%20runway%2C%20soft%20blue%20sky%2C%20clean%20terminal%20architecture%2C%20high-end%20travel%20advertising%2C%20realistic%20photography%2C%20elegant%20lighting%2C%20no%20text%2C%20wide%20composition&image_size=landscape_16_9';

  const previewDeals = useMemo(() => {
    if (!data) {
      return [];
    }

    return [...data.national.slice(0, 2), ...data.international.slice(0, 1)].slice(0, 3);
  }, [data]);

  const bookingHighlights = [
    { label: 'Origem', value: 'Brasil' },
    { label: 'Destino', value: 'Nacional e internacional' },
    { label: 'Viagem', value: 'Ida e volta ou somente ida' },
    { label: 'Acesso', value: user ? 'Busca completa' : 'Entre para continuar' },
  ];

  const featuredDestinations = useMemo(() => {
    return [
      {
        label: 'Nacional',
        title: 'Rio de Janeiro',
        description: 'Saidas frequentes para fins de semana, feriados e escapadas curtas.',
        imageUrl:
          'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=airline%20destination%20card%2C%20Rio%20de%20Janeiro%20beachfront%20and%20Sugarloaf%20mountain%2C%20premium%20travel%20advertising%2C%20soft%20morning%20light%2C%20realistic%20photography%2C%20clean%20commercial%20look%2C%20no%20text&image_size=portrait_4_3',
      },
      {
        label: 'Internacional',
        title: 'Lisboa',
        description: 'Rotas de longa distância com leitura constante de tarifas a partir do Brasil.',
        imageUrl:
          'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=airline%20destination%20card%2C%20Lisbon%20historic%20center%20and%20tram%2C%20premium%20travel%20advertising%2C%20golden%20hour%2C%20realistic%20photography%2C%20clean%20commercial%20look%2C%20no%20text&image_size=portrait_4_3',
      },
      {
        label: 'Internacional',
        title: 'Buenos Aires',
        description: 'Uma das rotas mais procuradas para viagens rápidas e períodos sazonais.',
        imageUrl:
          'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=airline%20destination%20card%2C%20Buenos%20Aires%20avenue%20and%20classic%20architecture%2C%20premium%20travel%20advertising%2C%20soft%20sunset%20light%2C%20realistic%20photography%2C%20clean%20commercial%20look%2C%20no%20text&image_size=portrait_4_3',
      },
    ];
  }, []);

  return (
    <div className="space-y-8">
      <section
        className="overflow-hidden border border-[var(--line-strong)] bg-[var(--paper)] shadow-[0_12px_32px_var(--shadow-soft)]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(15,39,64,0.88) 0%, rgba(15,39,64,0.76) 38%, rgba(15,39,64,0.3) 70%), url(${heroImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="grid gap-8 px-6 py-8 text-white lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-10">
          <div className="space-y-5">
            <p className="text-sm font-medium tracking-[0.02em] text-white/82">
              {user ? `Bem-vindo de volta, ${user.name}.` : 'Planeje a sua próxima viagem com saídas monitoradas a partir do Brasil.'}
            </p>
            <h1 className="max-w-4xl font-display text-5xl leading-[0.92] sm:text-6xl xl:text-7xl">
              Pesquise destinos, compare tarifas e avance para a melhor oportunidade.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/78">
              Uma experiência de busca mais próxima de reserva aérea, com seleção de rotas nacionais e internacionais e acompanhamento contínuo de preços.
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: Radar,
                  label: 'Rotas sob leitura',
                  value: data ? String(data.national.length + data.international.length).padStart(2, '0') : '--',
                },
                {
                  icon: Globe2,
                  label: 'Cobertura',
                  value: 'Brasil e exterior',
                },
                {
                  icon: ShieldCheck,
                  label: 'Conta',
                  value: user ? 'Acesso completo' : 'Entre para continuar',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.label} className="border border-white/16 bg-white/8 p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/68">{item.label}</p>
                        <p className="mt-3 font-display text-3xl">{item.value}</p>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center border border-white/18 bg-white/10">
                        <Icon size={18} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <section className="self-end border border-[var(--line-strong)] bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[0_16px_34px_rgba(15,39,64,0.18)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Iniciar pesquisa</p>
                <h2 className="mt-2 font-display text-3xl">Passagens saindo do Brasil</h2>
              </div>
              <Search size={18} className="text-[var(--muted)]" />
            </div>

            <div className="mt-4 grid gap-0 border border-[var(--line)] lg:grid-cols-2">
              {bookingHighlights.map((item) => (
                <div key={item.label} className="border-b border-[var(--line)] px-4 py-4 even:border-l lg:last:border-b-0 lg:[&:nth-last-child(2)]:border-b-0">
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{item.label}</p>
                  <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Link
                to={user ? '/buscar' : '/login'}
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-5 py-3 text-sm font-medium text-[var(--paper)] transition hover:bg-[color:#1f456b]"
              >
                <Search size={18} />
                {user ? 'Buscar passagens' : 'Entrar'}
              </Link>
              <Link
                to={user ? '/alertas' : '/login'}
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-5 py-3 text-sm font-medium transition hover:border-[var(--ink)] hover:bg-[var(--sky)]"
              >
                <BellRing size={18} />
                {user ? 'Meus alertas' : 'Acessar alertas'}
              </Link>
            </div>
          </section>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {[
          {
            title: 'Tarifa monitorada',
            description: 'Leitura recorrente para encontrar a melhor janela de compra.',
          },
          {
            title: 'Datas flexiveis',
            description: 'Compare rotas com ida e volta ou somente ida com a mesma base de busca.',
          },
          {
            title: 'Acompanhamento privado',
            description: 'Salve trajetos na sua conta e continue a consulta quando quiser.',
          },
        ].map((item) => (
          <article key={item.title} className="border border-[var(--line-strong)] bg-[var(--paper)] px-5 py-4 shadow-[0_8px_20px_var(--shadow-soft)]">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{item.title}</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          {
            step: '01',
            title: 'Pesquisar o destino',
            description: 'Comece pela vitrine inicial e siga para a busca detalhada quando quiser refinar a rota.',
          },
          {
            step: '02',
            title: 'Comparar a melhor tarifa',
            description: 'Consulte preço, duração, companhia e datas antes de seguir para a reserva.',
          },
          {
            step: '03',
            title: 'Acompanhar a rota',
            description: 'Salve destinos importantes para receber leitura contínua dentro da sua conta.',
          },
        ].map((item) => (
            <article key={item.step} className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_28px_var(--shadow-soft)]">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">{item.step}</p>
            <h2 className="mt-3 font-display text-3xl">{item.title}</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {featuredDestinations.map((item) => (
          <article key={item.title} className="overflow-hidden border border-[var(--line-strong)] bg-[var(--paper)] shadow-[0_10px_28px_var(--shadow-soft)]">
            <div
              className="h-56 border-b border-[var(--line)] bg-cover bg-center"
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(15,39,64,0.08), rgba(15,39,64,0.28)), url(${item.imageUrl})`,
              }}
            />
            <div className="p-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{item.label}</p>
              <h2 className="mt-3 font-display text-4xl">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
              <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                <ArrowRight size={16} />
                Ver tarifas dessa rota
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Ofertas em destaque</p>
            <h2 className="font-display text-4xl">Tarifas selecionadas para começar a sua viagem</h2>
          </div>
          {!user ? (
            <Link to="/login" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
              <LockKeyhole size={16} />
              Entrar para continuar
            </Link>
          ) : (
            <Link to="/buscar" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
              <ArrowRight size={16} />
              Abrir busca
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-[320px] animate-pulse border border-[var(--line-strong)] bg-[var(--paper)]" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {previewDeals.map((deal) => (
              <DealCard key={deal.id} deal={deal} variant={user ? 'default' : 'preview'} />
            ))}
          </div>
        )}
      </section>

      {!user ? (
        <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <article className="border border-[var(--line-strong)] bg-[var(--ink)] p-6 text-[var(--paper)] shadow-[0_10px_28px_rgba(15,39,64,0.18)]">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/70">Conta pessoal</p>
            <h2 className="mt-3 font-display text-4xl leading-[0.92]">A busca completa e os alertas ficam disponíveis dentro da sua conta.</h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/78">
              Isso mantém a home objetiva e concentra a parte operacional em um ambiente reservado para acompanhar rotas, preços e histórico de leitura.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-sm border border-[var(--paper)] bg-[var(--paper)] px-5 py-3 text-sm font-medium text-[var(--ink)]"
              >
                Entrar na conta
              </Link>
            </div>
          </article>

          <div className="grid gap-4 md:grid-cols-3">
            {(data?.trends ?? []).map((trend) => (
              <article key={trend.id} className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_0_var(--shadow-soft)]">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                  {trend.scope === 'national' ? 'Radar nacional' : 'Radar internacional'}
                </p>
                <h3 className="mt-2 font-display text-3xl">{trend.label}</h3>
                <p className="mt-4 text-3xl font-semibold">{formatCurrency(trend.lowestPrice, trend.currency)}</p>
                <p className="mt-2 inline-flex rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-2 text-xs font-medium uppercase tracking-[0.14em]">
                  {formatTrend(trend.percentDelta)}
                </p>
                <p className="mt-3 text-sm text-[var(--muted)]">{trend.note}</p>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-3">
            {(data?.trends ?? []).map((trend) => (
              <article key={trend.id} className="border border-[var(--line-strong)] bg-[var(--paper)] p-5 shadow-[0_10px_0_var(--shadow-soft)]">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                  {trend.scope === 'national' ? 'Radar nacional' : 'Radar internacional'}
                </p>
                <h2 className="mt-2 font-display text-3xl">{trend.label}</h2>
                <div className="mt-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">Menor leitura</p>
                    <p className="font-display text-4xl">{formatCurrency(trend.lowestPrice, trend.currency)}</p>
                  </div>
                  <p className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-2 text-sm font-medium uppercase tracking-[0.14em]">
                    {formatTrend(trend.percentDelta)}
                  </p>
                </div>
                <p className="mt-3 text-sm text-[var(--muted)]">{trend.note}</p>
              </article>
            ))}
          </section>

          <section className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Nacional</p>
                <h2 className="font-display text-4xl">Oportunidades dentro do Brasil</h2>
              </div>
              <Link to="/buscar" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                <ArrowRight size={16} />
                Buscar mais rotas
              </Link>
            </div>

            {isLoading ? (
              <div className="grid gap-4 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-[320px] animate-pulse border border-[var(--line-strong)] bg-[var(--paper)]" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-3">
                {(data?.national ?? []).map((deal) => (
                  <DealCard key={deal.id} deal={deal} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Internacional</p>
                <h2 className="font-display text-4xl">Promocoes para sair do Brasil</h2>
              </div>
              <Link to="/alertas" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                <BellRing size={16} />
                Ir para meus alertas
              </Link>
            </div>

            {isLoading ? (
              <div className="grid gap-4 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-[320px] animate-pulse border border-[var(--line-strong)] bg-[var(--paper)]" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-3">
                {(data?.international ?? []).map((deal) => (
                  <DealCard key={deal.id} deal={deal} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function HeroSignal() {
  return (
    <div className="relative overflow-hidden border border-[var(--line-strong)] bg-[var(--panel)] p-5">
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Destinos em destaque</p>
        <h2 className="mt-2 font-display text-3xl">Uma vitrine inicial para escolher a sua proxima viagem</h2>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <svg viewBox="0 0 560 320" className="w-full border border-[var(--line-strong)] bg-[var(--paper)] p-3" aria-hidden="true">
          <rect x="20" y="26" width="520" height="268" rx="16" fill="var(--paper)" stroke="var(--line-strong)" strokeWidth="2" />
          <rect x="42" y="48" width="154" height="88" rx="10" fill="var(--ink)" />
          <rect x="214" y="48" width="144" height="88" rx="10" fill="var(--sky)" />
          <rect x="376" y="48" width="142" height="88" rx="10" fill="var(--panel)" />
          <rect x="42" y="156" width="216" height="116" rx="10" fill="var(--panel)" stroke="var(--line-strong)" strokeWidth="2" />
          <rect x="278" y="156" width="240" height="50" rx="10" fill="var(--paper)" stroke="var(--line-strong)" strokeWidth="2" />
          <rect x="278" y="222" width="240" height="50" rx="10" fill="var(--paper)" stroke="var(--line-strong)" strokeWidth="2" />
          <path d="M76 214 C126 188, 168 202, 228 174" fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M304 250 C350 210, 394 238, 434 196 C458 172, 486 168, 506 150" fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="108" cy="88" r="10" fill="var(--paper)" />
          <circle cx="140" cy="88" r="10" fill="var(--paper)" />
          <circle cx="172" cy="88" r="10" fill="var(--paper)" />
          <rect x="232" y="72" width="104" height="10" rx="5" fill="var(--ink)" opacity="0.18" />
          <rect x="232" y="92" width="88" height="10" rx="5" fill="var(--ink)" opacity="0.18" />
          <rect x="398" y="70" width="80" height="10" rx="5" fill="var(--ink)" opacity="0.18" />
          <rect x="398" y="92" width="98" height="10" rx="5" fill="var(--ink)" opacity="0.18" />
        </svg>

        <div className="grid gap-3">
          {[
            'Tarifas em destaque para rotas selecionadas',
            'Busca detalhada com datas e aeroportos',
            'Alertas privados para acompanhar valores',
            'Links diretos para seguir para a compra',
          ].map((item) => (
            <div key={item} className="border border-[var(--line-strong)] bg-[var(--paper)] px-4 py-4 text-sm text-[var(--muted)]">
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
