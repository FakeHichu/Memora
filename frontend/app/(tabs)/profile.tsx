import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PhotoGrid } from '@/components/memory/PhotoGrid';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { useMyMemories } from '@/hooks/useMyMemories';
import { useProfile } from '@/hooks/useProfile';
import { count } from '@/lib/format';
import { useStyles } from '@/providers/ThemeProvider';

const RECENT = 6;

export default function ProfileScreen() {
  const styles = useStyles(createStyles);
  const { user, name, username, avatar, isLoading, refresh: refreshProfile } = useProfile();
  const { circles } = useCircles();
  const { memories, refresh } = useMyMemories();
  const hearts = memories.reduce((sum, memory) => sum + memory.hearts, 0);

  return (
    <Screen
      title="Profile"
      tabs
      action={<IconButton icon="cog" label="Settings" onPress={() => router.push('/settings')} />}
      onRefresh={() => Promise.all([refreshProfile(), refresh()])}
    >
      {isLoading ? (
        <Loading />
      ) : !user ? (
        <EmptyState
          title="You are not signed in"
          mood="wave"
          message="Sign in to share photos with your class."
          action={{ label: 'Sign in', onPress: () => router.replace('/login') }}
        />
      ) : (
        <>
          <View style={styles.person}>
            <Avatar name={name} photoUri={avatar} size={72} />
            <View style={styles.names}>
              <Text style={styles.name}>{name}</Text>
              {username ? <Text style={styles.muted}>@{username}</Text> : null}
            </View>
          </View>
          <Text style={styles.stats}>
            {count(memories.length, 'photo')}, {count(hearts, 'heart')}, {count(circles.length, 'circle')}
          </Text>
          <Button title="Edit profile" variant="secondary" onPress={() => router.push('/edit-profile')} />
        </>
      )}
      {memories.length > 0 && (
        <View style={styles.recent}>
          <Text style={styles.heading} accessibilityRole="header">
            Latest photos
          </Text>
          <PhotoGrid memories={memories.slice(0, RECENT)} lead />
          {memories.length > RECENT && (
            <Button title={`See all ${memories.length}`} variant="quiet" onPress={() => router.navigate('/memories')} />
          )}
        </View>
      )}
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    person: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
    names: { flex: 1, minWidth: 0 },
    name: { ...typography.title, color: colors.textPrimary },
    muted: { ...typography.body, color: colors.textMuted },
    stats: { ...typography.body, color: colors.textSecondary, marginVertical: -spacing.sm },
    recent: { gap: spacing.md },
    heading: { ...typography.heading, color: colors.textPrimary },
  });
