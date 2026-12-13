import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import type { Session, User } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { supabase } from './client';

// Complete the browser session for OAuth on native platforms
if (Platform.OS !== 'web') WebBrowser.maybeCompleteAuthSession();

type ExchangeResult = {
  data: { session: Session | null; user: User | null } | null;
  error: Error | null;
};

const inFlightExchanges = new Map<string, Promise<ExchangeResult>>();
const completedExchanges = new Set<string>();

/**
 * Returns the canonical OAuth redirect URI shared across sign-in and callback handling.
 */
export function getAuthRedirectUri(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/callback`;
  }
  return makeRedirectUri({
    scheme: 'memora',
    path: 'callback',
  });
}

/**
 * Exchanges a PKCE authorization code for a Supabase session exactly once.
 * Prevents duplicate code exchanges when both WebBrowser.openAuthSessionAsync
 * and the Expo Router callback screen observe the same redirect URL.
 */
export async function exchangeAuthCodeOnce(code: string): Promise<ExchangeResult> {
  if (!supabase) {
    return { data: null, error: new Error('Supabase is not configured.') };
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return { data: null, error: new Error('Missing authorization code.') };
  }

  if (completedExchanges.has(trimmed)) {
    const { data, error } = await supabase.auth.getSession();
    return {
      data: data ? { session: data.session, user: data.session?.user ?? null } : null,
      error,
    };
  }

  const existing = inFlightExchanges.get(trimmed);
  if (existing) {
    return existing;
  }

  const exchangePromise: Promise<ExchangeResult> = (async () => {
    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(trimmed);
      if (error) {
        return { data: null, error };
      }
      completedExchanges.add(trimmed);
      return { data: { session: data.session, user: data.user }, error: null };
    } catch (err) {
      return {
        data: null,
        error: err instanceof Error ? err : new Error('Failed to complete sign-in.'),
      };
    } finally {
      inFlightExchanges.delete(trimmed);
    }
  })();

  inFlightExchanges.set(trimmed, exchangePromise);
  return exchangePromise;
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error };
}

export async function signUpWithEmail(email: string, password: string, displayName?: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: getAuthRedirectUri(),
    },
  });
  return { data, error };
}

export async function signInWithGoogle() {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };

  try {
    const redirectTo = getAuthRedirectUri();

    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      return { data: { session: null, user: null }, error };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      return { data: null, error };
    }

    if (!data?.url) {
      return {
        data: null,
        error: new Error('No authorization URL returned from Supabase.'),
      };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type === 'cancel') {
      return {
        data: null,
        error: new Error('Sign-in was cancelled.'),
      };
    }

    if (result.type === 'dismiss') {
      return {
        data: null,
        error: new Error('Sign-in browser was closed before completing.'),
      };
    }

    if (result.type === 'success' && result.url) {
      const callbackUrl = new URL(result.url);
      const callbackError =
        callbackUrl.searchParams.get('error_description') ||
        callbackUrl.searchParams.get('error');
      if (callbackError) {
        return { data: null, error: new Error(callbackError) };
      }

      const code = callbackUrl.searchParams.get('code');
      if (code) {
        return exchangeAuthCodeOnce(code);
      }

      // Check for implicit flow fallback if provider returned tokens directly
      const hashParams = new URLSearchParams(callbackUrl.hash.replace(/^#/, ''));
      const accessToken =
        hashParams.get('access_token') || callbackUrl.searchParams.get('access_token');
      const refreshToken =
        hashParams.get('refresh_token') || callbackUrl.searchParams.get('refresh_token');
      if (accessToken && refreshToken) {
        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          return { data: null, error: sessionError };
        }
        return { data: sessionData, error: null };
      }

      return {
        data: null,
        error: new Error('No authentication code returned from sign-in.'),
      };
    }

    return {
      data: null,
      error: new Error('Sign-in did not complete successfully.'),
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error('Unknown sign-in error.'),
    };
  }
}

export async function signOut() {
  if (!supabase) return { error: new Error('Supabase is not configured.') };
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function resetPasswordForEmail(email: string) {
  if (!supabase) return { error: new Error('Supabase is not configured.') };
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  return { error };
}
