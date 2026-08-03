import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';

type AuthMode = 'login' | 'register';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<AuthMode>('login');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/alertas" replace />;
  }

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/alertas';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const email = String(formData.get('email') ?? '');
      const password = String(formData.get('password') ?? '');

      if (mode === 'register') {
        await register({
          name: String(formData.get('name') ?? ''),
          email,
          password,
        });
      } else {
        await login({ email, password });
      }

      navigate(redirectTo, { replace: true });
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Nao foi possivel autenticar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="border border-[var(--line-strong)] bg-[var(--paper)] p-6 shadow-[0_10px_28px_var(--shadow-soft)]">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Area do cliente</p>
        <h1 className="mt-3 font-display text-5xl leading-[0.92]">Entre para continuar a sua pesquisa e acompanhar tarifas salvas.</h1>
        <p className="mt-5 text-sm leading-6 text-[var(--muted)]">
          A sua conta reúne pesquisa detalhada, acompanhamento de preços e o histórico das rotas que voce quer observar.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            'Pesquisa completa com destinos globais',
            'Tarifas acompanhadas por rota',
            'Acesso rapido as rotas salvas',
            'Cadastro simples com email e senha',
          ].map((item) => (
            <div key={item} className="rounded-sm border border-[var(--line-strong)] bg-[var(--panel)] px-3 py-3 text-sm text-[var(--muted)]">
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[var(--line-strong)] bg-[var(--paper)] p-6 shadow-[0_10px_28px_var(--shadow-soft)]">
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Identificacao</p>
            <p className="mt-2 text-sm text-[var(--muted)]">Acesse sua conta para continuar.</p>
          </div>
          <LockKeyhole size={18} className="text-[var(--muted)]" />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-sm font-medium ${
              mode === 'login'
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                : 'border-[var(--line-strong)] bg-[var(--panel)] text-[var(--ink)]'
            }`}
          >
            <LogIn size={16} />
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-sm font-medium ${
              mode === 'register'
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                : 'border-[var(--line-strong)] bg-[var(--panel)] text-[var(--ink)]'
            }`}
          >
            <UserPlus size={16} />
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' ? (
            <label className="block space-y-2">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Nome</span>
              <input
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
              />
            </label>
          ) : null}

          <label className="block space-y-2">
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              required
              className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">Senha</span>
            <input
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={8}
              className="w-full rounded-sm border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-3 transition focus:border-[var(--ink)]"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[var(--ink)] bg-[var(--ink)] px-4 py-3 text-sm font-medium text-[var(--paper)] transition hover:bg-[color:#1f456b]"
          >
            <LockKeyhole size={16} />
            {isSubmitting ? 'Processando…' : mode === 'login' ? 'Acessar area do cliente' : 'Criar conta'}
          </button>

          {error ? (
            <p aria-live="polite" className="text-sm font-semibold text-red-700">
              {error}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
