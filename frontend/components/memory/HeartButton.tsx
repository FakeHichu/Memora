import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icons';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { Touchable } from '@/components/ui/Touchable';
import { layout, spacing, springs, typography } from '@/constants/theme';
import { count } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { useAppTheme } from '@/providers/ThemeProvider';

const SPARKS = [0, 1, 2, 3, 4, 5];

type HeartButtonProps = { hearts: number; hearted: boolean; onPress: () => void };

export function HeartButton({ hearts, hearted, onPress }: HeartButtonProps) {
  const { colors } = useAppTheme();
  const scale = useSharedValue(1);
  const burst = useSharedValue(1);
  const beat = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const color = hearted ? colors.error : colors.textMuted;

  const press = () => {
    haptics.tap();
    scale.set(withSequence(withTiming(0.7, { duration: 80 }), withSpring(1, springs.pop)));
    if (!hearted) {
      burst.set(0);
      burst.set(withTiming(1, { duration: 450 }));
    }
    onPress();
  };

  return (
    <Touchable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={`${hearted ? 'Remove heart' : 'Heart'}, ${count(hearts, 'heart')}`}
      accessibilityState={{ selected: hearted }}
      style={styles.button}
    >
      <View>
        {SPARKS.map((spark) => (
          <Spark key={spark} angle={(spark / SPARKS.length) * Math.PI * 2} progress={burst} color={colors.error} />
        ))}
        <Animated.View style={beat}>
          <Icon name={hearted ? 'heart-filled' : 'heart'} size={22} color={color} />
        </Animated.View>
      </View>
      <RollingNumber value={hearts} style={[styles.count, { color }]} />
    </Touchable>
  );
}

function Spark({ angle, progress, color }: { angle: number; progress: SharedValue<number>; color: string }) {
  const fly = useAnimatedStyle(() => {
    const t = progress.get();
    const distance = 8 + t * 14;
    return {
      opacity: t === 1 ? 0 : 1 - t,
      transform: [{ translateX: Math.cos(angle) * distance }, { translateY: Math.sin(angle) * distance }],
    };
  });
  return <Animated.View style={[styles.spark, { backgroundColor: color }, fly]} />;
}

const styles = StyleSheet.create({
  button: {
    minWidth: layout.touch,
    minHeight: layout.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  spark: { position: 'absolute', left: 9, top: 9, width: 4, height: 4, borderRadius: 2 },
  count: { ...typography.label, fontVariant: ['tabular-nums'] },
});
