import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { resolveBackendUrl } from '@/lib/backend-url';
import { supabase } from '@/lib/supabase/client';

const backendUrl = resolveBackendUrl({
  configuredUrl:
    process.env.EXPO_PUBLIC_BACKEND_URL ?? (Constants.expoConfig?.extra?.backendUrl as string | undefined),
  platformOS: Platform.OS,
  isDev: __DEV__,
});

type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; timeoutMs?: number };

/** Calls the Memora API as the signed-in user. Throws an Error with a message fit to show. */
export async function api<T = unknown>(
  path: string,
  { method = 'GET', body, timeoutMs = 8000 }: Options = {},
): Promise<T> {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  if (!data.session) throw new Error('Sign in to continue.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${backendUrl}/api${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach Memora. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Something went wrong (${response.status}).`);
  return result as T;
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.';
