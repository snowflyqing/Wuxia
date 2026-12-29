/**
 * Runtime feature flags for switching between the full online build and a pure
 * standalone / TapTap mainland offline build (VITE_STANDALONE_MODE=true).
 */
export function resolveStandaloneMode(rawValue: unknown): boolean {
  if (typeof rawValue === 'boolean') return rawValue;
  if (typeof rawValue !== 'string') return false;
  const normalized = rawValue.trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

export function normalizeConfiguredWsUrl(rawValue: unknown): string {
  if (typeof rawValue !== 'string') return '';
  const trimmed = rawValue.trim();
  if (!trimmed) return '';

  let candidate = trimmed.replace(/\/+$/, '');
  if (candidate.startsWith('http://')) {
    candidate = `ws://${candidate.slice('http://'.length)}`;
  } else if (candidate.startsWith('https://')) {
    candidate = `wss://${candidate.slice('https://'.length)}`;
  } else if (!candidate.startsWith('ws://') && !candidate.startsWith('wss://')) {
    candidate = `ws://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (!parsed.pathname || parsed.pathname === '/') {
      parsed.pathname = '/ws';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function resolveWsUrl(
  configuredUrl: unknown,
  fallbackProtocol: string,
  fallbackHost: string
): string {
  const custom = normalizeConfiguredWsUrl(configuredUrl);
  if (custom) return custom;
  const proto = fallbackProtocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${fallbackHost}/ws`;
}

const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env;

export const IS_STANDALONE_MODE = resolveStandaloneMode(env?.VITE_STANDALONE_MODE);
export const CONFIGURED_WS_URL = normalizeConfiguredWsUrl(env?.VITE_WS_URL);

export const ENABLE_ONLINE_SERVICES = !IS_STANDALONE_MODE;
export const ENABLE_CLOUD_DRIVE = ENABLE_ONLINE_SERVICES;
export const ENABLE_LEADERBOARD = ENABLE_ONLINE_SERVICES;
export const ENABLE_MULTIPLAYER = ENABLE_ONLINE_SERVICES || Boolean(CONFIGURED_WS_URL);
