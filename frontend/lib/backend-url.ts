const DEFAULT_PORT = '4000';

type Options = { configuredUrl?: string | null; platformOS: string; isDev: boolean };

/**
 * Picks the API address. The Android emulator cannot reach the computer through
 * localhost, so in development that is rewritten to 10.0.2.2.
 */
export function resolveBackendUrl({ configuredUrl, platformOS, isDev }: Options): string {
  const configured = (configuredUrl ?? '').trim().replace(/\/+$/, '');
  if (platformOS !== 'android') return configured || `http://localhost:${DEFAULT_PORT}`;
  if (!configured) return `http://10.0.2.2:${DEFAULT_PORT}`;
  return isDev ? configured.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/, '$110.0.2.2') : configured;
}
