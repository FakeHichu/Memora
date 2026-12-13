import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_PORT = '4000';

export interface BackendUrlOptions {
  configuredUrl?: string | null;
  platformOS?: string;
  isDev?: boolean;
}

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Pure URL resolver so platform behavior can be unit tested directly.
 *
 * Rules:
 * - Web: uses configured URL if present, otherwise http://localhost:4000
 * - Android: uses configured URL; in dev mode, rewrites localhost/127.0.0.1 to
 *   10.0.2.2 so the standard Android Studio emulator reaches the host backend.
 *   LAN IPs and production HTTPS URLs are preserved verbatim.
 * - iOS / other native: uses configured URL if present, otherwise http://localhost:4000
 */
export function resolveBackendUrl(options: BackendUrlOptions = {}): string {
  const platformOS = options.platformOS ?? Platform.OS;
  const isDev = options.isDev ?? (typeof __DEV__ !== 'undefined' ? __DEV__ : false);
  const rawConfigured =
    options.configuredUrl ??
    process.env.EXPO_PUBLIC_BACKEND_URL ??
    (Constants.expoConfig?.extra?.backendUrl as string | undefined) ??
    '';

  const configured = normalizeUrl(rawConfigured);

  if (platformOS === 'web') {
    return configured || `http://localhost:${DEFAULT_PORT}`;
  }

  if (platformOS === 'android') {
    if (!configured) {
      return `http://10.0.2.2:${DEFAULT_PORT}`;
    }

    if (isDev) {
      try {
        const parsed = new URL(configured);
        if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
          parsed.hostname = '10.0.2.2';
          return normalizeUrl(parsed.toString());
        }
      } catch {
        // Invalid URL; return as-is so the caller surfaces a clear network error
      }
    }

    return configured;
  }

  return configured || `http://localhost:${DEFAULT_PORT}`;
}

export function getBackendUrl(): string {
  return resolveBackendUrl();
}
