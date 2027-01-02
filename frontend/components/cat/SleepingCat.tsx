import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Ellipse, Path } from 'react-native-svg';
import { catColors, displayFont } from '@/constants/theme';
import { useAppTheme } from '@/providers/ThemeProvider';
import { Part } from './Cat';

/** Curled up, breathing slowly. */
export function SleepingCat({ size }: { size: number }) {
  const { mode } = useAppTheme();
  const still = useReducedMotion();
  const edge = catColors.edge[mode];
  const breath = useSharedValue(0);
  useEffect(() => {
    if (!still) breath.set(withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [still, breath]);
  const breathing = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + breath.get() * 0.05 }] }));

  return (
    <Animated.View style={{ width: size, height: size }}>
      <Part size={size} origin={[60, 111]} style={breathing}>
        <Path
          d="M17 104 C14 80 36 68 62 68 C94 68 110 86 106 103 C105 110 100 111 92 111 H28 C21 111 18 110 17 104 Z"
          fill={catColors.fur}
          stroke={edge}
          strokeWidth={1.5}
        />
      </Part>
      <Part size={size}>
        <Path d="M102 101 C94 112 72 112 56 106" stroke={edge} strokeWidth={12} strokeLinecap="round" fill="none" />
        <Path
          d="M102 101 C94 112 72 112 56 106"
          stroke={catColors.fur}
          strokeWidth={9}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M19 84 L17 63 Q17 60 20 62 L36 73 Z M57 84 L60 63 Q60 60 57 62 L41 73 Z"
          fill={catColors.fur}
          stroke={edge}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <Ellipse cx={38} cy={90} rx={23} ry={19} fill={catColors.fur} stroke={edge} strokeWidth={1.5} />
        <Path
          d="M25 90 Q30 95 35 90 M42 90 Q47 95 52 90"
          stroke={catColors.eye}
          strokeWidth={2.4}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M36.5 96 H40.5 L38.5 98.5 Z"
          fill={catColors.nose}
          stroke={catColors.nose}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </Part>
      {!still && (
        <>
          <Dream size={size} delay={0} left={0.48} />
          <Dream size={size} delay={1300} left={0.6} />
        </>
      )}
    </Animated.View>
  );
}

function Dream({ size, delay, left }: { size: number; delay: number; left: number }) {
  const { colors } = useAppTheme();
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }), -1)));
  }, [rise, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.sin(rise.get() * Math.PI),
    transform: [{ translateY: -rise.get() * size * 0.3 }, { scale: 0.7 + rise.get() * 0.5 }],
  }));
  return (
    <Animated.Text
      style={[
        styles.dream,
        { left: size * left, top: size * 0.48, fontSize: Math.max(12, size * 0.16), color: colors.textMuted },
        style,
      ]}
    >
      z
    </Animated.Text>
  );
}

const styles = StyleSheet.create({ dream: { position: 'absolute', fontFamily: displayFont } });
