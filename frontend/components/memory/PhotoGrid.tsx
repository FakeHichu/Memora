import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Touchable } from '@/components/ui/Touchable';
import { spacing } from '@/constants/theme';
import { dateStamp } from '@/lib/format';
import type { Memory } from '@/lib/memories';
import { Photo } from './Photo';

/** Photos in threes. With `lead`, the first one is large with two beside it. */
export function PhotoGrid({ memories, lead }: { memories: Memory[]; lead?: boolean }) {
  const hasLead = lead && memories.length >= 3;
  const rest = hasLead ? memories.slice(3) : memories;
  return (
    <View style={styles.grid}>
      {hasLead && (
        <>
          <Cell memory={memories[0]} style={styles.large} />
          <View style={styles.side}>
            <Cell memory={memories[1]} style={styles.full} />
            <Cell memory={memories[2]} style={styles.full} />
          </View>
        </>
      )}
      {rest.map((memory) => (
        <Cell key={memory.id} memory={memory} style={styles.third} />
      ))}
    </View>
  );
}

function Cell({ memory, style }: { memory: Memory; style: ViewStyle }) {
  return (
    <Touchable
      onPress={() => router.push(`/post/${memory.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${memory.caption || 'Photo'}, ${dateStamp(memory.createdAt)}`}
      style={[styles.cell, style]}
    >
      <Photo key={memory.id} uri={memory.uri} createdAt={memory.createdAt} ratio={1} small />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  // Negative margin cancels the padding of the outer cells so the grid lines up with the page.
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -spacing.xs / 2 },
  cell: { padding: spacing.xs / 2 },
  third: { width: '33.333%' },
  large: { width: '66.666%' },
  side: { width: '33.333%', justifyContent: 'space-between' },
  full: { width: '100%' },
});
