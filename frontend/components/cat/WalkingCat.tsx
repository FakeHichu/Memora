import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Circle, Path } from 'react-native-svg';
import { catColors } from '@/constants/theme';
import { useAppTheme } from '@/providers/ThemeProvider';
import { Part } from './Cat';

const LEGS = [
  { x: 40, turn: 1 },
  { x: 74, turn: -1 },
  { x: 47, turn: -1 },
  { x: 81, turn: 1 },
];
const TAIL = 'M30 62 C14 60 10 44 18 34 C21 30 25 33 23 37';

/** Walks on the spot while something loads. */
export function WalkingCat({ size = 96 }: { size?: number }) {
  const { mode } = useAppTheme();
  const edge = catColors.edge[mode];
  const stride = useSharedValue(-1);
  useEffect(() => {
    stride.set(withRepeat(withTiming(1, { duration: 330, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [stride]);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.abs(stride.get()) * size * 0.02 }] }));
  const tail = useAnimatedStyle(() => ({ transform: [{ rotate: `${stride.get() * 5}deg` }] }));

  return (
    <View style={{ width: size, height: size * 0.85 }}>
      <Animated.View style={[{ width: size, height: size, marginTop: -size * 0.15 }, bob]}>
        {LEGS.slice(0, 2).map((leg) => (
          <Leg key={leg.x} {...leg} size={size} stride={stride} edge={edge} />
        ))}
        <Part size={size} origin={[30, 62]} style={tail}>
          <Path d={TAIL} stroke={edge} strokeWidth={10} strokeLinecap="round" fill="none" />
          <Path d={TAIL} stroke={catColors.fur} strokeWidth={7.5} strokeLinecap="round" fill="none" />
        </Part>
        {LEGS.slice(2).map((leg) => (
          <Leg key={leg.x} {...leg} size={size} stride={stride} edge={edge} />
        ))}
        <Part size={size}>
          <Path
            d="M28 70 C26 54 38 52 52 54 C66 56 78 50 86 56 C94 64 90 84 78 85 C64 87 46 87 38 85 C31 83 29 78 28 70 Z"
            fill={catColors.fur}
            stroke={edge}
            strokeWidth={1.5}
          />
          <Path
            d="M79 42 L78 23 Q78 20 81 22 L93 32 Z M107 42 L110 25 Q110 21 107 23 L96 32 Z"
            fill={catColors.fur}
            stroke={edge}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <Circle cx={93} cy={48} r={17.5} fill={catColors.fur} stroke={edge} strokeWidth={1.5} />
          <Path d="M79 62 Q87 69 95 66" stroke={catColors.collar} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          <Circle cx={90} cy={46} r={4.4} fill={catColors.eye} />
          <Circle cx={103} cy={46} r={4.4} fill={catColors.eye} />
          <Circle cx={91.2} cy={46} r={2.4} fill={catColors.fur} />
          <Circle cx={104.2} cy={46} r={2.4} fill={catColors.fur} />
          <Path d="M96 53 H100 L98 55.5 Z" fill={catColors.nose} />
        </Part>
      </Animated.View>
    </View>
  );
}

type LegProps = { x: number; turn: number; size: number; stride: SharedValue<number>; edge: string };

function Leg({ x, turn, size, stride, edge }: LegProps) {
  const step = useAnimatedStyle(() => ({ transform: [{ rotate: `${stride.get() * turn * 24}deg` }] }));
  return (
    <Part size={size} origin={[x, 78]} style={step}>
      <Path d={`M${x} 80 V104`} stroke={edge} strokeWidth={11} strokeLinecap="round" />
      <Path d={`M${x} 76 V104`} stroke={catColors.fur} strokeWidth={8.5} strokeLinecap="round" />
    </Part>
  );
}
