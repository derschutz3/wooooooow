import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import type { AlertInput, AlertSnapshot, AuthUser, PriceAlert, TripScope } from '../../shared/types.js';

interface RouteCacheRecord<TPayload> {
  id: string;
  originCode: string;
  destinationCode: string;
  scope: TripScope;
  payload: TPayload;
  cachedAt: string;
  expiresAt: string;
}

interface StoredAlert extends PriceAlert {
  userId: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  passwordSalt: string;
}

interface StoredSession {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
}

interface StoreState {
  alerts: StoredAlert[];
  snapshots: AlertSnapshot[];
  routeCache: RouteCacheRecord<unknown>[];
  users: StoredUser[];
  sessions: StoredSession[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../data');
const dataFilePath = path.join(dataDir, 'flight-watch-store.json');

function ensureStore(): StoreState {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(dataFilePath)) {
    const initialState: StoreState = {
      alerts: [],
      snapshots: [],
      routeCache: [],
      users: [],
      sessions: [],
    };
    fs.writeFileSync(dataFilePath, JSON.stringify(initialState, null, 2), 'utf-8');
    return initialState;
  }

  const raw = fs.readFileSync(dataFilePath, 'utf-8');

  try {
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const normalizedState: StoreState = {
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts as StoredAlert[] : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
      routeCache: Array.isArray(parsed.routeCache) ? parsed.routeCache : [],
      users: Array.isArray(parsed.users) ? parsed.users as StoredUser[] : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions as StoredSession[] : [],
    };
    writeStore(normalizedState);
    return normalizedState;
  } catch {
    const resetState: StoreState = {
      alerts: [],
      snapshots: [],
      routeCache: [],
      users: [],
      sessions: [],
    };
    fs.writeFileSync(dataFilePath, JSON.stringify(resetState, null, 2), 'utf-8');
    return resetState;
  }
}

function writeStore(state: StoreState) {
  fs.writeFileSync(dataFilePath, JSON.stringify(state, null, 2), 'utf-8');
}

export function listAlerts() {
  return ensureStore().alerts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function stripAlertUserId(alert: StoredAlert): PriceAlert {
  const { userId: _userId, ...publicAlert } = alert;
  return publicAlert;
}

function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function listAlertsByUser(userId: string) {
  return ensureStore()
    .alerts.filter((alert) => alert.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(stripAlertUserId);
}

export function listAllAlerts() {
  return ensureStore().alerts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createAlert(userId: string, input: AlertInput) {
  const state = ensureStore();
  const now = new Date().toISOString();

  const alert: StoredAlert = {
    id: randomUUID(),
    userId,
    originCode: input.originCode,
    destinationCode: input.destinationCode,
    originLabel: input.originLabel,
    destinationLabel: input.destinationLabel,
    departureDate: input.departureDate,
    maxTargetPrice: input.maxTargetPrice,
    scope: input.scope,
    frequencyHours: input.frequencyHours,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  state.alerts.unshift(alert);
  writeStore(state);
  return stripAlertUserId(alert);
}

export function updateAlert(
  userId: string,
  alertId: string,
  patch: Partial<Pick<PriceAlert, 'frequencyHours' | 'isActive' | 'maxTargetPrice'>>,
) {
  const state = ensureStore();
  const target = state.alerts.find((alert) => alert.id === alertId && alert.userId === userId);

  if (!target) {
    return null;
  }

  if (typeof patch.frequencyHours === 'number') {
    target.frequencyHours = patch.frequencyHours;
  }

  if (typeof patch.isActive === 'boolean') {
    target.isActive = patch.isActive;
  }

  if (typeof patch.maxTargetPrice === 'number') {
    target.maxTargetPrice = patch.maxTargetPrice;
  }

  target.updatedAt = new Date().toISOString();
  writeStore(state);
  return stripAlertUserId(target);
}

export function removeAlert(userId: string, alertId: string) {
  const state = ensureStore();
  const alertCountBefore = state.alerts.length;
  state.alerts = state.alerts.filter((alert) => !(alert.id === alertId && alert.userId === userId));
  state.snapshots = state.snapshots.filter((snapshot) => snapshot.alertId !== alertId);
  writeStore(state);
  return state.alerts.length !== alertCountBefore;
}

export function recordSnapshot(alertId: string, lowestPrice: number, averagePrice: number, currency: string) {
  const state = ensureStore();
  const snapshot: AlertSnapshot = {
    id: randomUUID(),
    alertId,
    lowestPrice,
    averagePrice,
    currency,
    checkedAt: new Date().toISOString(),
  };

  state.snapshots.unshift(snapshot);

  const alert = state.alerts.find((item) => item.id === alertId);
  if (alert) {
    alert.lastLowestPrice = lowestPrice;
    alert.lastCheckedAt = snapshot.checkedAt;
    alert.updatedAt = snapshot.checkedAt;
  }

  state.snapshots = state.snapshots.slice(0, 400);
  writeStore(state);
  return snapshot;
}

export function listSnapshots(alertId: string) {
  return ensureStore().snapshots.filter((snapshot) => snapshot.alertId === alertId);
}

export function listRecentSnapshots() {
  return ensureStore().snapshots;
}

export function getRouteCache<TPayload>(originCode: string, destinationCode: string, scope: TripScope) {
  const now = Date.now();
  const state = ensureStore();
  const cacheItem = state.routeCache.find((item) => {
    return (
      item.originCode === originCode &&
      item.destinationCode === destinationCode &&
      item.scope === scope &&
      new Date(item.expiresAt).getTime() > now
    );
  });

  return (cacheItem?.payload as TPayload | undefined) ?? null;
}

export function setRouteCache<TPayload>(
  originCode: string,
  destinationCode: string,
  scope: TripScope,
  payload: TPayload,
  ttlMinutes = 30,
) {
  const state = ensureStore();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000).toISOString();

  state.routeCache = state.routeCache.filter((item) => {
    return !(
      item.originCode === originCode &&
      item.destinationCode === destinationCode &&
      item.scope === scope
    );
  });

  state.routeCache.unshift({
    id: randomUUID(),
    originCode,
    destinationCode,
    scope,
    payload,
    cachedAt: now.toISOString(),
    expiresAt,
  });

  state.routeCache = state.routeCache.slice(0, 200);
  writeStore(state);
}

export function findUserByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  return ensureStore().users.find((user) => user.email === normalizedEmail) ?? null;
}

export function findUserById(userId: string) {
  return ensureStore().users.find((user) => user.id === userId) ?? null;
}

export function createUser(input: { email: string; name: string; passwordHash: string; passwordSalt: string }) {
  const state = ensureStore();
  const user: StoredUser = {
    id: randomUUID(),
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    passwordHash: input.passwordHash,
    passwordSalt: input.passwordSalt,
    createdAt: new Date().toISOString(),
  };

  state.users.unshift(user);
  writeStore(state);
  return user;
}

export function sanitizeUser(user: StoredUser): AuthUser {
  const { passwordHash: _passwordHash, passwordSalt: _passwordSalt, ...publicUser } = user;
  return publicUser;
}

export function createSession(userId: string, rawToken: string, maxAgeSeconds: number) {
  const state = ensureStore();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + maxAgeSeconds * 1000).toISOString();
  const session: StoredSession = {
    id: randomUUID(),
    userId,
    tokenHash: hashSessionToken(rawToken),
    createdAt: now.toISOString(),
    expiresAt,
  };

  state.sessions = state.sessions.filter((item) => item.userId !== userId);
  state.sessions.unshift(session);
  writeStore(state);
  return session;
}

export function findSession(rawToken: string) {
  const state = ensureStore();
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();

  state.sessions = state.sessions.filter((session) => new Date(session.expiresAt).getTime() > now);
  writeStore(state);

  return state.sessions.find((session) => session.tokenHash === tokenHash) ?? null;
}

export function deleteSession(rawToken: string) {
  const state = ensureStore();
  const tokenHash = hashSessionToken(rawToken);
  const countBefore = state.sessions.length;
  state.sessions = state.sessions.filter((session) => session.tokenHash !== tokenHash);
  writeStore(state);
  return countBefore !== state.sessions.length;
}
