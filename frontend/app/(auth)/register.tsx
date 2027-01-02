import { router } from 'expo-router';
import React, { useState } from 'react';
import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { GoogleButton } from '@/components/ui/GoogleButton';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useShyCat } from '@/hooks/useShyCat';
import { errorMessage } from '@/lib/api';
import { getAuthRedirectUri, signInWithGoogle } from '@/lib/supabase/auth';
import { supabase } from '@/lib/supabase/client';
import { ensureProfile } from '@/lib/supabase/profile';
import { authErrorMessage, emailError, nameError, passwordError } from '@/lib/validate';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const { mood, passwordProps } = useShyCat(Boolean(error));
  const problems = { name: nameError(name), email: emailError(email), password: passwordError(password, 8) };

  const register = async () => {
    setChecked(true);
    setError(null);
    if (problems.name || problems.email || problems.password) return;
    if (!supabase) return setError('Memora is not connected to a server yet.');
    setBusy('email');
    try {
      const { data, error: failure } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            username: name
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9_]/g, '_'),
          },
          emailRedirectTo: getAuthRedirectUri(),
        },
      });
      if (failure) return setError(authErrorMessage(failure.message));
      if (!data.session) return setSentTo(email.trim());
      await ensureProfile(data.session.user);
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
    } else if (data?.user) {
      await ensureProfile(data.user);
      router.replace('/home');
    }
  };

  if (sentTo) {
    return (
      <Screen centered>
        <EmptyState
          title="Check your email"
          mood="wave"
          message={`A confirmation link is on its way to ${sentTo}. Open it, then sign in.`}
          action={{ label: 'Go to sign in', onPress: () => router.replace('/login') }}
        />
      </Screen>
    );
  }

  return (
    <AuthScreen
      title="Create an account"
      message="Then join your class with its invite code."
      error={error}
      mood={mood}
      footer={{ text: 'Already have an account?', link: 'Sign in', href: '/login' }}
    >
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        error={checked ? problems.name : null}
        hint="Your classmates see this on your photos."
        autoComplete="name"
        autoCapitalize="words"
      />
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
        hint="At least 8 characters."
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={register}
      />
      <Button title="Create account" onPress={register} loading={busy === 'email'} disabled={busy === 'google'} />
      <GoogleButton onPress={google} loading={busy === 'google'} disabled={busy === 'email'} />
    </AuthScreen>
  );
}
