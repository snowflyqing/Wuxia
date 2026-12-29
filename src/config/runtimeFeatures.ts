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

export const IS_STANDALONE_MODE = resolveStandaloneMode(
  (import.meta as ImportMeta & { env?: Record<string, unknown> }).env?.VITE_STANDALONE_MODE
);

export const ENABLE_ONLINE_SERVICES = !IS_STANDALONE_MODE;
export const ENABLE_CLOUD_DRIVE = ENABLE_ONLINE_SERVICES;
export const ENABLE_LEADERBOARD = ENABLE_ONLINE_SERVICES;
export const ENABLE_MULTIPLAYER = ENABLE_ONLINE_SERVICES;
