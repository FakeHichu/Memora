import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PhotoGrid } from '@/components/memory/PhotoGrid';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { GridSkeleton } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { useMyMemories } from '@/hooks/useMyMemories';
import { count, groupByMonth } from '@/lib/format';
import { useStyles } from '@/providers/ThemeProvider';

/** Your own photos by month, with search. */
export default function MemoriesScreen() {
  const styles = useStyles(createStyles);
  const { memories, isLoading, failed, refresh } = useMyMemories();
  const [query, setQuery] = useState('');

  const words = query.trim().toLowerCase();
  const found = memories.filter(({ caption, createdAt }) =>
    `${caption} ${new Date(createdAt).toLocaleDateString(undefined, { dateStyle: 'full' })}`
      .toLowerCase()
      .includes(words),
  );

  return (
    <Screen
      title="Your photos"
      subtitle={memories.length ? count(memories.length, 'photo') : undefined}
      tabs
      onRefresh={refresh}
    >
      {failed && <Text style={styles.warning}>Some circles did not load. Pull down to try again.</Text>}
      {isLoading ? (
        <GridSkeleton />
      ) : !memories.length ? (
        <EmptyState
          title="Nothing here yet"
          message="Every photo you add shows up here, sorted by month."
          action={{ label: 'Add a photo', onPress: () => router.push('/create') }}
        />
      ) : (
        <>
          <TextField
            label="Search"
            value={query}
            onChangeText={setQuery}
            placeholder="Caption, day or month"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {groupByMonth(found).map((group) => (
            <View key={group.title} style={styles.month}>
              <View style={styles.monthRow}>
                <Text style={styles.heading} accessibilityRole="header">
                  {group.title}
                </Text>
                <Text style={styles.count}>{group.items.length}</Text>
              </View>
              <PhotoGrid memories={group.items} lead />
            </View>
          ))}
          {!found.length && <Text style={styles.note}>No photos match “{query.trim()}”.</Text>}
        </>
      )}
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    month: { gap: spacing.md },
    monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    heading: { ...typography.heading, color: colors.textPrimary },
    count: { ...typography.small, color: colors.textMuted, fontVariant: ['tabular-nums'] },
    note: { ...typography.body, color: colors.textMuted },
    warning: { ...typography.small, color: colors.warning },
  });
