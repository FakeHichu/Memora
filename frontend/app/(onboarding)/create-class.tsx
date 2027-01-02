import { router } from 'expo-router';
import React, { useState } from 'react';
import { InviteCode } from '@/components/InviteCode';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useCircles, type Circle } from '@/contexts/CircleContext';
import { errorMessage } from '@/lib/api';

export default function CreateCircleScreen() {
  const { createCircle } = useCircles();
  const [name, setName] = useState('');
  const [school, setSchool] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Circle | null>(null);

  const nameProblem = name.trim().length >= 3 ? null : 'Use at least 3 characters';
  const yearProblem = /^20\d{2}$/.test(year.trim()) ? null : 'Enter a year, such as 2027';

  const create = async () => {
    setChecked(true);
    setError(null);
    if (nameProblem || yearProblem) return;
    setBusy(true);
    try {
      setCreated(
        await createCircle({
          name: name.trim(),
          schoolName: school.trim() || undefined,
          academicYear: Number(year),
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <Screen title={`${created.name} is ready`} subtitle="Send this code to your classmates so they can join.">
        {created.joinCode && <InviteCode code={created.joinCode} circleName={created.name} />}
        <Button title="Open circle" onPress={() => router.replace('/circle')} />
      </Screen>
    );
  }

  return (
    <Screen back="/circle" title="Create a circle" subtitle="Only people with the invite code can see its photos.">
      <TextField
        label="Circle name"
        value={name}
        onChangeText={setName}
        error={checked ? nameProblem : null}
        placeholder="12-A"
        maxLength={60}
      />
      <TextField label="School (optional)" value={school} onChangeText={setSchool} maxLength={100} />
      <TextField
        label="Academic year"
        value={year}
        onChangeText={setYear}
        error={checked ? (yearProblem ?? error) : null}
        keyboardType="number-pad"
        maxLength={4}
        onSubmitEditing={create}
      />
      <Button title="Create circle" onPress={create} loading={busy} />
      <Button title="Join one with a code instead" variant="quiet" onPress={() => router.replace('/join-class')} />
    </Screen>
  );
}
