import type { AuthUser } from '../../shared/types';

interface ApiResponse<TData> {
  success: boolean;
  data: TData;
  error?: string;
}

async function authRequest<TData>(input: RequestInfo, init?: RequestInit): Promise<TData> {
  const response = await fetch(input, {
    credentials: 'same-origin',
    ...init,
  });
  const payload = (await response.json()) as ApiResponse<TData>;

  if (!response.ok || !payload.success) {
    throw new Error(payload.error ?? 'Falha de autenticação.');
  }

  return payload.data;
}

export function fetchCurrentUser() {
  return authRequest<AuthUser>('/api/auth/me');
}

export function register(payload: { name: string; email: string; password: string }) {
  return authRequest<AuthUser>('/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export function login(payload: { email: string; password: string }) {
  return authRequest<AuthUser>('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export async function logout() {
  await authRequest<{ success: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}
