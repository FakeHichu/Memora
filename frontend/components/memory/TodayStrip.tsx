import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { isToday } from '@/lib/format';
import type { Memory } from '@/lib/memories';
import { useStyles } from '@/providers/ThemeProvider';

const SHOWN = 4;

type TodayStripProps = { posts: Memory[]; memberCount: number; userId?: string; idea?: string | null };

/** Who in the circle has added a photo today. Until you have, it also offers an idea and a way to add yours. */
export function TodayStrip({ posts, memberCount, userId, idea }: TodayStripProps) {
  const styles = useStyles(createStyles);
  const today = posts.filter((post) => isToday(post.createdAt));
  const people = [...new Map(today.map((post) => [post.authorId, post])).values()];
  const mine = people.some((post) => post.authorId === userId);
  const total = Math.max(memberCount, people.length);

  const message =
    people.length === 0
      ? 'No photos today yet'
      : people.length === total
        ? 'Everyone has added a photo today'
        : `${people.length} of ${total} added a photo today`;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        {people.length > 0 && (
          <View style={styles.faces}>
            {people.slice(0, SHOWN).map((post, index) => (
              <Animated.View
                key={post.authorId}
                entering={ZoomIn.springify()
                  .damping(14)
                  .mass(1)
                  .delay(120 + index * 70)}
                style={[styles.face, index > 0 && styles.overlap]}
              >
                <Avatar name={post.authorName ?? ''} photoUri={post.authorAvatar} size={32} />
              </Animated.View>
            ))}
          </View>
        )}
        <Text style={styles.text}>{message}</Text>
      </View>
      {!mine && (
        <View style={styles.row}>
          <Text style={styles.idea}>{idea ?? 'Add one from your day'}</Text>
          <Button title="Add yours" onPress={() => router.push('/create')} />
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { gap: spacing.lg, padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.card },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    faces: { flexDirection: 'row' },
    face: { borderRadius: radius.round, borderWidth: 2, borderColor: colors.card },
    overlap: { marginLeft: -spacing.md },
    text: { ...typography.small, flex: 1, color: colors.textMuted },
    idea: { ...typography.heading, flex: 1, color: colors.textPrimary },
  });
