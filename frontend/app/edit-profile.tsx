import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { spacing } from '@/constants/theme';
import { useProfile } from '@/hooks/useProfile';
import { errorMessage } from '@/lib/api';
import { pickPhoto } from '@/lib/pick-photo';
import { supabase } from '@/lib/supabase/client';
import { nameError } from '@/lib/validate';

export default function EditProfileScreen() {
  const profile = useProfile();
  if (profile.isLoading || !profile.user) {
    return (
      <Screen back="/profile" title="Edit profile">
        {profile.isLoading ? (
          <Loading />
        ) : (
          <EmptyState
            title="You are not signed in"
            mood="wave"
            message="Sign in to change your name and picture."
            action={{ label: 'Sign in', onPress: () => router.replace('/login') }}
          />
        )}
      </Screen>
    );
  }
  return <Form userId={profile.user.id} name={profile.name} username={profile.username} avatar={profile.avatar} />;
}

type FormProps = { userId: string; name: string; username: string; avatar: string | null };

function Form({ userId, ...initial }: FormProps) {
  const showToast = useToast();
  const [name, setName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [busy, setBusy] = useState(false);

  const usernameProblem = username.length >= 3 ? null : 'Use at least 3 characters';

  const changePhoto = async () => {
    try {
      const uri = await pickPhoto('library', true);
      if (!uri) return;
      // shortcut: a 128px picture is kept in the profile row itself, move to a storage bucket if pictures get bigger
      const small = await manipulateAsync(uri, [{ resize: { width: 128, height: 128 } }], {
        compress: 0.7,
        format: SaveFormat.JPEG,
        base64: true,
      });
      setAvatar(`data:image/jpeg;base64,${small.base64}`);
    } catch (error) {
      showToast(errorMessage(error), 'error');
    }
  };

  const save = async () => {
    if (!supabase || nameError(name) || usernameProblem) return;
    setBusy(true);
    const { error } = await supabase.from('profiles').upsert({
      id: userId,
      display_name: name.trim(),
      username,
      avatar_path: avatar,
      updated_at: new Date().toISOString(),
    });
    setBusy(false);
    if (error) {
      showToast(error.code === '23505' ? 'That username is taken' : 'Could not save your profile. Try again.', 'error');
      return;
    }
    showToast('Profile saved');
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen back="/profile" title="Edit profile">
      <View style={styles.picture}>
        <Avatar name={name} photoUri={avatar} size={88} />
        <Button title="Change picture" variant="secondary" onPress={changePhoto} disabled={busy} />
      </View>
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        error={nameError(name)}
        autoCapitalize="words"
        maxLength={60}
      />
      <TextField
        label="Username"
        value={username}
        onChangeText={(text) => setUsername(text.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
        error={usernameProblem}
        hint="Letters, numbers and underscores."
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={30}
      />
      <Button title="Save" onPress={save} loading={busy} disabled={Boolean(nameError(name) || usernameProblem)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  picture: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
