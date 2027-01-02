import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { exchangeAuthCodeOnce } from '@/lib/supabase/auth';
import { supabase } from '@/lib/supabase/client';
import { ensureProfile } from '@/lib/supabase/profile';
import { saveRememberMe, skipRememberMeCheck } from '@/lib/supabase/remember-me';
import { useAppTheme } from '@/providers/ThemeProvider';

/** Google sign-in and email links land here. */
export default function CallbackScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const { code } = params;
  const denied = params.error_description || params.error;
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const finish = async () => {
      if (denied) throw new Error(denied);
      if (!supabase) throw new Error('Memora is not connected to a server yet.');
      skipRememberMeCheck();
      if (code) {
        const { error } = await exchangeAuthCodeOnce(code);
        if (error) throw error;
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error('The sign-in link may have expired.');
      await saveRememberMe(true);
      await ensureProfile(data.session.user);
      if (active) router.replace('/home');
    };

    finish().catch((error: Error) => active && setFailure(error.message));
    return () => {
      active = false;
    };
  }, [code, denied]);

  return (
    <Screen centered>
      {failure ? (
        <EmptyState
          title="Sign-in did not finish"
          mood="sad"
          message={failure}
          action={{ label: 'Back to sign in', onPress: () => router.replace('/login') }}
        />
      ) : (
        <ActivityIndicator color={colors.accent} accessibilityLabel="Signing you in" />
      )}
    </Screen>
  );
}
