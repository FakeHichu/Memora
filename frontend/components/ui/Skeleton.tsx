import React, { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { radius, spacing } from '@/constants/theme';
import { useAppTheme } from '@/providers/ThemeProvider';

/** Breathes gently while content loads. */
function Pulse({ children }: React.PropsWithChildren) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.5, { duration: 900 }), -1, true));
  }, [opacity]);
  const breathing = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View style={breathing} accessibilityRole="progressbar" accessibilityLabel="Loading photos">
      {children}
    </Animated.View>
  );
}

function Block({
  width = '100%',
  height,
  ratio,
  round,
}: {
  width?: DimensionValue;
  height?: number;
  ratio?: number;
  round?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        width,
        height,
        aspectRatio: ratio,
        borderRadius: round ? radius.round : radius.photo,
        backgroundColor: colors.card,
      }}
    />
  );
}

/** Same shape as a feed post, so nothing jumps when the photo arrives. */
export function FeedSkeleton() {
  return (
    <Pulse>
      <View style={styles.post}>
        <Block ratio={4 / 5} />
        <View style={styles.meta}>
          <Block width={36} height={36} round />
          <View style={styles.lines}>
            <Block width="40%" height={14} />
            <Block width="20%" height={12} />
          </View>
        </View>
      </View>
    </Pulse>
  );
}

export function GridSkeleton() {
  return (
    <Pulse>
      <View style={styles.grid}>
        {[0, 1, 2].map((cell) => (
          <View key={cell} style={styles.cell}>
            <Block ratio={1} />
          </View>
        ))}
      </View>
    </Pulse>
  );
}

const styles = StyleSheet.create({
  post: { gap: spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  lines: { flex: 1, gap: spacing.xs },
  grid: { flexDirection: 'row', margin: -spacing.xs / 2 },
  cell: { width: '33.333%', padding: spacing.xs / 2 },
});
