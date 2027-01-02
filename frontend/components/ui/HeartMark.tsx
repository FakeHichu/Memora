import React, { useEffect } from 'react';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '@/providers/ThemeProvider';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 300;
const OUTER =
  'M60 98 C45 86 16 68 16 42 C16 24 32 14 47 24 C53 28 58 35 60 40 C62 35 67 28 73 24 C88 14 104 24 104 42 C104 68 75 86 60 98 Z';
const INNER =
  'M60 88 C48 78 28 62 28 44 C28 32 39 24 50 31 C55 34 58 39 60 44 C62 39 65 34 70 31 C81 24 92 32 92 44 C92 62 72 78 60 88 Z';

/** The Memora mark: two hearts drawn in one line. It draws itself once when it appears. */
export function HeartMark({ size = 48 }: { size?: number }) {
  const { colors } = useAppTheme();
  const outer = useSharedValue(LENGTH);
  const inner = useSharedValue(LENGTH);

  useEffect(() => {
    const drawing = { duration: 800, easing: Easing.inOut(Easing.cubic) };
    outer.set(withTiming(0, drawing));
    inner.set(withDelay(250, withTiming(0, drawing)));
  }, [outer, inner]);

  const outerProps = useAnimatedProps(() => ({ strokeDashoffset: outer.get() }));
  const innerProps = useAnimatedProps(() => ({ strokeDashoffset: inner.get() }));
  const line = { stroke: colors.accent, strokeLinejoin: 'round', strokeDasharray: [LENGTH, LENGTH] } as const;

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none" accessibilityLabel="Memora">
      <AnimatedPath d={OUTER} strokeWidth="9" animatedProps={outerProps} {...line} />
      <AnimatedPath d={INNER} strokeWidth="6" opacity={0.6} animatedProps={innerProps} {...line} />
    </Svg>
  );
}
