import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { onPhoto, springs } from '@/constants/theme';

type Place = { turn: number; x: number; y: number };

/** Where each print lands, back of the pile first, for one, two or three prints. */
const PLACES: Place[][] = [
  [{ turn: -2, x: 0, y: 0.03 }],
  [
    { turn: 7, x: 0.13, y: 0 },
    { turn: -4, x: -0.1, y: 0.03 },
  ],
  [
    { turn: -9, x: -0.2, y: -0.01 },
    { turn: 7, x: 0.19, y: 0.02 },
    { turn: -2, x: 0, y: 0.03 },
  ],
];

/** Up to three photos as paper prints that fan out from one pile. The text beside it describes them. */
export function PrintStack({ uris, size }: { uris: string[]; size: number }) {
  const spread = useSharedValue(0);
  useEffect(() => {
    spread.set(withDelay(150, withSpring(1, springs.settle)));
  }, [spread]);

  const prints = uris.filter(Boolean).slice(0, 3);
  const places = PLACES[prints.length - 1];
  return (
    <View
      style={{ width: size * 1.64, height: size * 1.3 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      {prints.map((uri, index) => (
        <Print key={uri} uri={uri} size={size} place={places[index]} spread={spread} />
      ))}
    </View>
  );
}

type PrintProps = { uri: string; size: number; place: Place; spread: SharedValue<number> };

function Print({ uri, size, place, spread }: PrintProps) {
  const landed = useAnimatedStyle(() => ({
    transform: [
      { translateX: place.x * size * spread.get() },
      { translateY: place.y * size * spread.get() },
      { rotate: `${place.turn * spread.get()}deg` },
    ],
  }));
  const border = Math.max(3, size * 0.05);
  return (
    <Animated.View
      style={[
        styles.print,
        { width: size, left: size * 0.32, top: size * 0.05, padding: border, paddingBottom: border * 3.2 },
        landed,
      ]}
    >
      <Image source={{ uri }} style={styles.picture} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  print: {
    position: 'absolute',
    backgroundColor: onPhoto.paper,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: onPhoto.paperEdge,
  },
  picture: { width: '100%', aspectRatio: 1, backgroundColor: onPhoto.paperEdge },
});
