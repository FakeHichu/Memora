import { router } from 'expo-router';
import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { useCircles } from '@/contexts/CircleContext';
import { errorMessage } from '@/lib/api';

export default function JoinCircleScreen() {
  const { joinCircle } = useCircles();
  const showToast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    setError(null);
    setBusy(true);
    try {
      const circle = await joinCircle(code.trim().toUpperCase());
      showToast(`You joined ${circle.name}`);
      router.replace('/circle');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back="/circle" title="Join a circle" subtitle="Ask whoever created it for the invite code.">
      <TextField
        label="Invite code"
        value={code}
        onChangeText={setCode}
        error={error}
        hint="8 letters and numbers."
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={8}
        onSubmitEditing={join}
      />
      <Button title="Join" onPress={join} loading={busy} disabled={!code.trim()} />
      <Button title="Create a circle instead" variant="quiet" onPress={() => router.replace('/create-class')} />
    </Screen>
  );
}
