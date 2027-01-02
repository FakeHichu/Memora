import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { GoogleButton } from '@/components/ui/GoogleButton';
import { TextField } from '@/components/ui/TextField';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useShyCat } from '@/hooks/useShyCat';
import { errorMessage } from '@/lib/api';
import { signInWithGoogle } from '@/lib/supabase/auth';
import { supabase } from '@/lib/supabase/client';
import { ensureProfile } from '@/lib/supabase/profile';
import { saveRememberMe } from '@/lib/supabase/remember-me';
import { authErrorMessage, emailError, passwordError } from '@/lib/validate';
import { useStyles } from '@/providers/ThemeProvider';

export default function LoginScreen() {
  const styles = useStyles(createStyles);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { mood, passwordProps } = useShyCat(Boolean(error));
  const problems = { email: emailError(email), password: passwordError(password, 6) };

  const signIn = async () => {
    setChecked(true);
    setError(null);
    if (problems.email || problems.password) return;
    if (!supabase) return setError('Memora is not connected to a server yet.');
    setBusy('email');
    try {
      const { data, error: failure } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (failure) return setError(authErrorMessage(failure.message));
      await saveRememberMe(remember);
      await ensureProfile(data.user);
      router.replace('/home');
    } catch (err) {
      setError(authErrorMessage(errorMessage(err)));
    } finally {
      setBusy(null);
    }
  };

  const google = async () => {
    setError(null);
    setBusy('google');
    const { data, error: failure } = await signInWithGoogle();
    setBusy(null);
    if (failure) {
      if (!/cancel|closed/i.test(failure.message)) setError(authErrorMessage(failure.message));
      return;
    }
    // On web the page is already on its way to Google and comes back through /callback.
    if (data?.user) {
      await saveRememberMe(true);
      await ensureProfile(data.user);
      router.replace('/home');
    }
  };

  return (
    <AuthScreen
      title="Sign in to Memora"
      error={error}
      mood={mood}
      footer={{ text: 'New here?', link: 'Create an account', href: '/register' }}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={checked ? problems.email : null}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextField
        label="Password"
        {...passwordProps}
        value={password}
        onChangeText={setPassword}
        error={checked ? problems.password : null}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={signIn}
      />
      <View style={styles.options}>
        <Pressable
          onPress={() => setRemember(!remember)}
          style={styles.remember}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: remember }}
          accessibilityLabel="Stay signed in"
        >
          <View style={[styles.box, remember && styles.boxChecked]}>{remember && <View style={styles.tick} />}</View>
          <Text style={styles.optionText}>Stay signed in</Text>
        </Pressable>
        <Link href="/forgot-password" style={styles.link}>
          Forgot password?
        </Link>
      </View>
      <Button title="Sign in" onPress={signIn} loading={busy === 'email'} disabled={busy === 'google'} />
      <GoogleButton onPress={google} loading={busy === 'google'} disabled={busy === 'email'} />
      <Button title="Use without an account" variant="quiet" onPress={() => router.replace('/home')} />
    </AuthScreen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    options: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginVertical: -spacing.md,
    },
    remember: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    box: {
      width: 20,
      height: 20,
      borderRadius: radius.photo,
      borderWidth: 2,
      borderColor: colors.textMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
    tick: {
      width: 6,
      height: 10,
      marginTop: -2,
      borderRightWidth: 2,
      borderBottomWidth: 2,
      borderColor: colors.onAccent,
      transform: [{ rotate: '45deg' }],
    },
    optionText: { ...typography.small, color: colors.textSecondary },
    link: { ...typography.small, fontWeight: '600', color: colors.accent, paddingVertical: spacing.md },
  });
