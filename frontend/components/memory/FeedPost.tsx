import { router } from 'expo-router';
import React, { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { layout, onPhoto, spacing, springs, typography, type ThemeColors } from '@/constants/theme';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icons';
import { Touchable } from '@/components/ui/Touchable';
import { count, timeAgo } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import type { Memory } from '@/lib/memories';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';
import { HeartButton } from './HeartButton';
import { Photo } from './Photo';

const DOUBLE_TAP_MS = 260;

type FeedPostProps = { memory: Memory; onHeart: () => void };

/** One photo in the feed. Tap opens it, double tap hearts it. */
export function FeedPost({ memory, onHeart }: FeedPostProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  const pendingTap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burst = useSharedValue(0);
  const burstStyle = useAnimatedStyle(() => ({ opacity: burst.get(), transform: [{ scale: burst.get() }] }));
  const open = () => router.push(`/post/${memory.id}`);

  const tapPhoto = () => {
    if (!pendingTap.current) {
      pendingTap.current = setTimeout(() => {
        pendingTap.current = null;
        open();
      }, DOUBLE_TAP_MS);
      return;
    }
    clearTimeout(pendingTap.current);
    pendingTap.current = null;
    burst.set(withSequence(withSpring(1, springs.pop), withDelay(250, withTiming(0, { duration: 180 }))));
    haptics.tap();
    if (!memory.hearted) onHeart();
  };

  return (
    <View style={styles.post}>
      <Touchable
        pressedScale={0.985}
        onPress={tapPhoto}
        accessibilityRole="button"
        accessibilityLabel={`Open photo by ${memory.authorName}`}
      >
        <Photo uri={memory.uri} createdAt={memory.createdAt} caption={memory.caption} />
        <Animated.View style={[styles.burst, burstStyle]} pointerEvents="none">
          <Icon name="heart-filled" size={96} color={onPhoto.heart} />
        </Animated.View>
      </Touchable>
      <View style={styles.meta}>
        <Avatar name={memory.authorName ?? ''} photoUri={memory.authorAvatar} size={36} />
        <View style={styles.author}>
          <Text style={styles.name} numberOfLines={1}>
            {memory.authorName}
          </Text>
          <Text style={styles.time}>{timeAgo(memory.createdAt)}</Text>
        </View>
        <HeartButton hearts={memory.hearts} hearted={memory.hearted} onPress={onHeart} />
        <Touchable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`Open comments, ${count(memory.comments, 'comment')}`}
          style={styles.comments}
        >
          <Icon name="comment" size={20} color={colors.textMuted} />
          <Text style={styles.commentCount}>{memory.comments}</Text>
        </Touchable>
      </View>
      {memory.caption ? <Text style={styles.caption}>{memory.caption}</Text> : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    post: { gap: spacing.sm },
    burst: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
    meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    author: { flex: 1, minWidth: 0 },
    name: { ...typography.label, color: colors.textPrimary },
    time: { ...typography.caption, color: colors.textMuted },
    comments: {
      minWidth: layout.touch,
      minHeight: layout.touch,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
    },
    commentCount: { ...typography.label, color: colors.textMuted, fontVariant: ['tabular-nums'] },
    caption: { ...typography.body, color: colors.textPrimary },
  });
