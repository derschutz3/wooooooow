import { Link, NavLink } from 'react-router-dom';
import { BellRing, ChartColumn, LockKeyhole, LogIn, LogOut, Search, UserRound } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useAuth } from '@/auth/AuthProvider';

const navItems = [
  { to: '/', label: 'Inicio', icon: ChartColumn },
  { to: '/buscar', label: 'Passagens', icon: Search },
  { to: '/alertas', label: 'Acompanhar tarifa', icon: BellRing },
];

export function AppShell({ children }: PropsWithChildren) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--sand)] text-[var(--ink)]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1480px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <a
          href="#main-content"
          className="sr-only absolute left-4 top-4 border border-[var(--ink)] bg-[var(--paper)] px-3 py-2 text-sm font-semibold uppercase tracking-[0.14em] focus:not-sr-only"
        >
          Pular para o conteudo
        </a>
        <header className="sticky top-4 z-20 border border-[var(--line-strong)] bg-[color:rgba(255,255,255,0.96)] px-4 py-4 shadow-[0_10px_28px_var(--shadow-soft)] backdrop-blur-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3 text-xs text-[var(--muted)]">
            <div className="flex flex-wrap items-center gap-4">
              <span>Check-in</span>
              <span>Minhas viagens</span>
              <span>Atendimento</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span>Brasil</span>
              <span>Tarifas em promocao</span>
              <span>Bagagem</span>
            </div>
          </div>
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-6">
              <div className="space-y-1">
                <Link to="/" className="font-display text-3xl italic tracking-[0.02em] text-[var(--ink)]">
                  AeroRadar Promo
                </Link>
                <p className="max-w-2xl text-sm text-[var(--muted)]">
                  Passagens monitoradas para viagens saindo do Brasil, com pesquisa detalhada e acompanhamento privado por rota.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <nav className="flex flex-wrap items-center gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-sm font-medium transition ${
                          isActive
                            ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                            : 'border-[var(--line-strong)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--sky)]'
                        }`
                      }
                    >
                      <Icon size={16} />
                      {item.label}
                      {item.to !== '/' && !user ? <LockKeyhole size={14} /> : null}
                    </NavLink>
                  );
                })}
              </nav>

              {user ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-4 py-2 text-sm font-medium">
                    <UserRound size={16} />
                    {user.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="inline-flex items-center gap-2 rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-4 py-2 text-sm font-medium transition hover:border-[var(--ink)] hover:bg-[var(--panel)]"
                  >
                    <LogOut size={16} />
                    Sair
                  </button>
                </div>
              ) : (
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] hover:bg-[color:#1f456b]'
                    }`
                  }
                >
                  <LogIn size={16} />
                  Entrar
                </NavLink>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
