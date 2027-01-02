import { router } from 'expo-router';
import React, { useState } from 'react';
import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { resetPasswordForEmail } from '@/lib/supabase/auth';
import { authErrorMessage, emailError } from '@/lib/validate';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const send = async () => {
    setChecked(true);
    setError(null);
    if (emailError(email)) return;
    setBusy(true);
    const { error: failure } = await resetPasswordForEmail(email.trim());
    setBusy(false);
    if (failure) setError(authErrorMessage(failure.message));
    else setSent(true);
  };

  if (sent) {
    return (
      <Screen centered>
        <EmptyState
          title="Check your email"
          mood="wave"
          message={`If ${email.trim()} has an account, a reset link is on its way.`}
          action={{ label: 'Back to sign in', onPress: () => router.replace('/login') }}
        />
      </Screen>
    );
  }

  return (
    <AuthScreen
      title="Reset your password"
      message="Enter your email and we will send you a link."
      error={error}
      footer={{ text: 'Remembered it?', link: 'Sign in', href: '/login' }}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={checked ? emailError(email) : null}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onSubmitEditing={send}
      />
      <Button title="Send reset link" onPress={send} loading={busy} />
    </AuthScreen>
  );
}
