import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/providers/ThemeProvider';
import { supabase } from '@/lib/supabase/client';
import { exchangeAuthCodeOnce } from '@/lib/supabase/auth';

/**
 * OAuth callback handler.
 * Coordinates with exchangeAuthCodeOnce so the PKCE authorization code
 * is never exchanged twice when native WebBrowser and Expo Router both
 * receive the same redirect URI.
 */
export default function CallbackScreen() {
  const { code, error: callbackError, error_description: errorDescription } = useLocalSearchParams<{
    code?: string;
    error?: string;
    error_description?: string;
  }>();
  const { colors } = useAppTheme();
  const styles = createStyles(colors.background, colors.textPrimary);
  const [error, setError] = useState<string | null>(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    let redirectTimer: ReturnType<typeof setTimeout> | null = null;
    let isActive = true;

    const redirectToLogin = (message: string, delayMs: number = 2200) => {
      if (!isActive) return;
      setError(message);
      redirectTimer = setTimeout(() => {
        if (isActive) {
          router.replace('/(auth)/login');
        }
      }, delayMs);
    };

    const handleCallback = async () => {
      try {
        if (!supabase) {
          redirectToLogin('Authentication service not configured.');
          return;
        }

        if (callbackError || errorDescription) {
          redirectToLogin(errorDescription || callbackError || 'Sign-in was not completed.');
          return;
        }

        if (typeof code === 'string' && code.trim().length > 0) {
          const { error: exchangeError } = await exchangeAuthCodeOnce(code);
          if (exchangeError) {
            redirectToLogin(exchangeError.message || 'Could not complete sign-in.');
            return;
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!isActive) return;

        if (!session) {
          redirectToLogin('Sign-in did not establish a session. Redirecting...');
          return;
        }

        // Ensure profile record exists for OAuth users
        const { data: profile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!profile) {
          const username = session.user.email?.split('@')[0] || 'user';
          const displayName =
            session.user.user_metadata?.full_name ||
            session.user.user_metadata?.name ||
            session.user.user_metadata?.display_name ||
            username;

          await supabase.from('profiles').insert({
            id: session.user.id,
            username: username.toLowerCase(),
            display_name: displayName,
            avatar_url: session.user.user_metadata?.avatar_url || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }

        if (isActive) {
          router.replace('/(tabs)/home');
        }
      } catch {
        redirectToLogin('An error occurred while signing in. Redirecting...');
      }
    };

    handleCallback();

    return () => {
      isActive = false;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [code, callbackError, errorDescription]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {error ? (
          <>
            <Text style={styles.errorText}>{error}</Text>
            <ActivityIndicator size="small" color={colors.textPrimary} style={{ marginTop: 16 }} />
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.text}>Completing sign in...</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

function createStyles(background: string, textColor: string) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: background,
    },
    content: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 16,
    },
    text: {
      fontSize: 16,
      color: textColor,
      fontWeight: '600',
    },
    errorText: {
      fontSize: 14,
      color: '#EF4444',
      textAlign: 'center',
      paddingHorizontal: 32,
    },
  });
}
