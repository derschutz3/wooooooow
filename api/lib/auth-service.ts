import { pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { AuthUser } from '../../shared/types.js';
import {
  createSession,
  createUser,
  deleteSession,
  findSession,
  findUserByEmail,
  findUserById,
  sanitizeUser,
} from './data-store.js';

export const AUTH_COOKIE_NAME = 'flight_watch_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function hashPassword(password: string, salt: string) {
  return pbkdf2Sync(password, salt, 120000, 64, 'sha512').toString('hex');
}

export function createPasswordHash(password: string) {
  const salt = randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  return {
    passwordHash,
    passwordSalt: salt,
  };
}

export function verifyPassword(password: string, passwordHash: string, passwordSalt: string) {
  const candidateHash = hashPassword(password, passwordSalt);
  return timingSafeEqual(Buffer.from(candidateHash, 'hex'), Buffer.from(passwordHash, 'hex'));
}

export function buildSessionCookie(token: string) {
  const segments = [
    `${AUTH_COOKIE_NAME}=${token}`,
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    'HttpOnly',
    'SameSite=Lax',
  ];

  if (process.env.NODE_ENV === 'production') {
    segments.push('Secure');
  }

  return segments.join('; ');
}

export function buildClearSessionCookie() {
  const segments = [
    `${AUTH_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Lax',
  ];

  if (process.env.NODE_ENV === 'production') {
    segments.push('Secure');
  }

  return segments.join('; ');
}

export function extractSessionToken(cookieHeader?: string | null) {
  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(';').map((item) => item.trim());
  const target = cookies.find((cookie) => cookie.startsWith(`${AUTH_COOKIE_NAME}=`));

  if (!target) {
    return null;
  }

  return decodeURIComponent(target.slice(`${AUTH_COOKIE_NAME}=`.length));
}

export function createAuthenticatedSession(userId: string) {
  const rawToken = `${randomUUID()}-${randomBytes(24).toString('hex')}`;
  createSession(userId, rawToken, SESSION_MAX_AGE_SECONDS);

  return {
    token: rawToken,
    cookie: buildSessionCookie(rawToken),
  };
}

export function revokeAuthenticatedSession(rawToken: string | null) {
  if (!rawToken) {
    return false;
  }

  return deleteSession(rawToken);
}

export function getAuthenticatedUserByToken(rawToken: string | null): AuthUser | null {
  if (!rawToken) {
    return null;
  }

  const session = findSession(rawToken);
  if (!session) {
    return null;
  }

  const user = findUserById(session.userId);
  return user ? sanitizeUser(user) : null;
}

export function registerUser(input: { email: string; name: string; password: string }) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = input.name.trim();
  const normalizedPassword = input.password.trim();

  if (!normalizedName || normalizedName.length < 2) {
    throw new Error('Informe um nome com pelo menos 2 caracteres.');
  }

  if (!normalizedEmail.includes('@')) {
    throw new Error('Informe um email valido.');
  }

  if (normalizedPassword.length < 8) {
    throw new Error('A senha deve ter pelo menos 8 caracteres.');
  }

  if (findUserByEmail(normalizedEmail)) {
    throw new Error('Ja existe uma conta com esse email.');
  }

  const { passwordHash, passwordSalt } = createPasswordHash(normalizedPassword);
  const user = createUser({
    email: normalizedEmail,
    name: normalizedName,
    passwordHash,
    passwordSalt,
  });

  return sanitizeUser(user);
}

export function loginUser(input: { email: string; password: string }) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedPassword = input.password.trim();
  const user = findUserByEmail(normalizedEmail);

  if (!user || !verifyPassword(normalizedPassword, user.passwordHash, user.passwordSalt)) {
    throw new Error('Email ou senha invalidos.');
  }

  return sanitizeUser(user);
}
