import React, { useEffect, useRef } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { springs } from '@/constants/theme';

type SlidingPillProps = { index: number; slotWidth: number; width: number; style?: StyleProp<ViewStyle> };

/** Marks the chosen item. The front edge moves faster than the back, so the pill stretches as it travels. */
export function SlidingPill({ index, slotWidth, width, style }: SlidingPillProps) {
  const start = index * slotWidth + (slotWidth - width) / 2;
  const left = useSharedValue(start);
  const right = useSharedValue(start + width);
  const previous = useRef({ index, slotWidth });

  useEffect(() => {
    const resized = previous.current.slotWidth !== slotWidth;
    const forward = index > previous.current.index;
    previous.current = { index, slotWidth };
    if (resized) {
      left.set(start);
      right.set(start + width);
      return;
    }
    left.set(withSpring(start, forward ? springs.trail : springs.lead));
    right.set(withSpring(start + width, forward ? springs.lead : springs.trail));
  }, [index, slotWidth, start, width, left, right]);

  const position = useAnimatedStyle(() => ({
    width: Math.max(0, right.get() - left.get()),
    transform: [{ translateX: left.get() }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: 0 }, style, position]} />;
}
