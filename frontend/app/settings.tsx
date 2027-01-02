import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { Button } from '@/components/ui/Button';
import { List, Row } from '@/components/ui/List';
import { ReminderSetting } from '@/components/ReminderSetting';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { useToast } from '@/components/ui/Toast';
import { typography, type ThemeColors, type ThemeMode } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { confirm } from '@/lib/dialog';
import { signOut } from '@/lib/supabase/auth';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

export default function SettingsScreen() {
  const styles = useStyles(createStyles);
  const { mode, setMode } = useAppTheme();
  const { user } = useAuth();
  const showToast = useToast();

  const leave = async () => {
    const sure = await confirm({
      title: 'Sign out?',
      message: 'Your shared photos stay in your circles.',
      action: 'Sign out',
    });
    if (!sure) return;
    const { error } = await signOut();
    if (error) showToast(error.message, 'error');
    else router.replace('/login');
  };

  return (
    <Screen back="/profile" title="Settings">
      <Segmented label="Theme" options={THEMES} value={mode} onChange={setMode} />
      {Platform.OS !== 'web' && <ReminderSetting />}
      {user && (
        <List title="Account">
          <Row label="Edit profile" detail={user.email} icon="user" onPress={() => router.push('/edit-profile')} />
        </List>
      )}
      <Text style={styles.note}>
        Photos are private to each circle. Only its members can open them, and every photo link expires.
      </Text>
      {user ? (
        <Button title="Sign out" variant="destructive" onPress={leave} />
      ) : (
        <Button title="Sign in" onPress={() => router.replace('/login')} />
      )}
      <Text style={styles.note}>Memora {Constants.expoConfig?.version}</Text>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({ note: { ...typography.small, color: colors.textMuted } });
