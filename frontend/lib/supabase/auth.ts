import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { Platform } from 'react-native';
import { supabase } from './client';

// Complete the browser session for OAuth
if (Platform.OS !== 'web') WebBrowser.maybeCompleteAuthSession();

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
      emailRedirectTo: Platform.OS === 'web'
        ? `${window.location.origin}/callback`
        : makeRedirectUri({ scheme: 'memora', path: 'callback' }),
    },
  });
  return { data, error };
}

export async function signInWithGoogle() {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };

  try {
    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/callback` },
      });
      return { data: { session: null, user: null }, error };
    }

    // Create the redirect URI
    const redirectTo = makeRedirectUri({
      scheme: 'memora',
      path: 'callback',
    });

    console.log('OAuth redirect URI:', redirectTo);

    // Start the OAuth flow
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      console.error('OAuth initialization error:', error);
      return { data: null, error };
    }

    if (!data?.url) {
      return { 
        data: null, 
        error: new Error('No authorization URL returned from Supabase') 
      };
    }

    // Open the OAuth URL in the browser
    const result = await WebBrowser.openAuthSessionAsync(
      data.url,
      redirectTo
    );

    console.log('WebBrowser result:', result);

    if (result.type === 'cancel') {
      return { 
        data: null, 
        error: new Error('OAuth cancelled by user') 
      };
    }

    if (result.type === 'dismiss') {
      return { 
        data: null, 
        error: new Error('OAuth dismissed by user') 
      };
    }

    if (result.type === 'success' && result.url) {
      const callbackUrl = new URL(result.url);
      const callbackError = callbackUrl.searchParams.get('error_description') || callbackUrl.searchParams.get('error');
      if (callbackError) {
        console.error('OAuth callback error:', callbackError);
        return { data: null, error: new Error(callbackError) };
      }

      // Try PKCE code exchange first
      const code = callbackUrl.searchParams.get('code');
      if (code) {
        console.log('Exchanging PKCE code for session');
        const { data: sessionData, error: sessionError } = await supabase.auth.exchangeCodeForSession(code);
        if (sessionError) {
          console.error('Code exchange error:', sessionError);
          return { data: null, error: sessionError };
        }
        console.log('Session obtained via PKCE');
        return { data: sessionData, error: null };
      }

      // Fallback: Support Supabase implicit flow redirects as well as PKCE callbacks.
      const params = new URLSearchParams(callbackUrl.hash.replace(/^#/, ''));
      const accessToken = params.get('access_token') || callbackUrl.searchParams.get('access_token');
      const refreshToken = params.get('refresh_token') || callbackUrl.searchParams.get('refresh_token');
      if (accessToken && refreshToken) {
        console.log('Setting session from implicit flow tokens');
        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          console.error('Set session error:', sessionError);
          return { data: null, error: sessionError };
        }
        console.log('Session set successfully');
        return { data: sessionData, error: null };
      }

      console.error('No valid auth tokens found in callback URL');
      return { 
        data: null, 
        error: new Error('No authentication tokens found in callback') 
      };
    }

    return { 
      data: null, 
      error: new Error('OAuth flow did not complete successfully') 
    };
  } catch (err) {
    console.error('OAuth error:', err);
    return { 
      data: null, 
      error: err instanceof Error ? err : new Error('Unknown OAuth error') 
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
