import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { springs } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type TouchableProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; pressedScale?: number };

/** A Pressable that gives under the finger and springs back. */
export function Touchable({ style, pressedScale = 0.96, onPressIn, onPressOut, ...props }: TouchableProps) {
  const scale = useSharedValue(1);
  const give = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        scale.set(withTiming(pressedScale, { duration: 80 }));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, springs.press));
        onPressOut?.(event);
      }}
      style={[style, give]}
    />
  );
}
