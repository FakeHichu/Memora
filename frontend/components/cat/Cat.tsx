import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { catColors, springs } from '@/constants/theme';
import { haptics } from '@/lib/haptics';
import { useAppTheme } from '@/providers/ThemeProvider';
import { SleepingCat } from './SleepingCat';

/**
 * sit: watches and blinks. happy: hops. sad: ears down. sleep: curls up. shy: paws over its eyes.
 * peek: one paw lifted. snap: takes a picture. wave: says hello.
 */
export type CatMood = 'sit' | 'happy' | 'sad' | 'sleep' | 'shy' | 'peek' | 'snap' | 'wave';

type CatProps = { mood?: CatMood; size?: number; /** Lets people tap it to make it do something. */ playful?: boolean };

const TRICKS: CatMood[] = ['happy', 'wave', 'snap', 'shy'];
const TRICK_MS = 1600;

/** Memora's black cat. It carries the camera. */
export function Cat({ mood = 'sit', size = 96, playful }: CatProps) {
  const [trick, setTrick] = useState<CatMood | null>(null);
  const next = useRef(0);

  useEffect(() => {
    if (!trick) return;
    const timer = setTimeout(() => setTrick(null), TRICK_MS);
    return () => clearTimeout(timer);
  }, [trick]);

  const shown = trick ?? mood;
  const cat = shown === 'sleep' ? <SleepingCat size={size} /> : <SittingCat mood={shown} size={size} />;
  if (!playful) {
    return (
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {cat}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        setTrick(TRICKS[next.current++ % TRICKS.length]);
      }}
      accessibilityRole="button"
      accessibilityLabel="Play with the cat"
    >
      {cat}
    </Pressable>
  );
}

function SittingCat({ mood, size }: { mood: CatMood; size: number }) {
  const { mode } = useAppTheme();
  const still = useReducedMotion();
  const edge = catColors.edge[mode];
  const tail = useSharedValue(0);
  const blink = useSharedValue(1);
  const hop = useSharedValue(0);
  const squash = useSharedValue(1);
  const tilt = useSharedValue(0);
  const ears = useSharedValue(0);
  const leftArm = useSharedValue(0);
  const rightArm = useSharedValue(0);
  const reach = useSharedValue(0);
  const camera = useSharedValue(0);
  const flash = useSharedValue(0);

  // Always alive a little: the tail sways and the eyes blink now and then.
  useEffect(() => {
    if (still) return;
    const sway = { duration: 1500, easing: Easing.inOut(Easing.sin) };
    tail.set(withRepeat(withSequence(withTiming(12, sway), withTiming(-8, sway)), -1, true));
    blink.set(
      withRepeat(
        withSequence(
          withDelay(2800, withTiming(0.08, { duration: 70 })),
          withTiming(1, { duration: 110 }),
          withDelay(4100, withTiming(0.08, { duration: 70 })),
          withTiming(1, { duration: 110 }),
        ),
        -1,
      ),
    );
    return () => {
      cancelAnimation(tail);
      cancelAnimation(blink);
    };
  }, [still, tail, blink]);

  useEffect(() => {
    const covering = mood === 'shy' || mood === 'peek' || mood === 'snap';
    leftArm.set(withSpring(mood === 'shy' || mood === 'peek' ? 194 : mood === 'snap' ? 174 : 0, springs.paw));
    reach.set(withSpring(covering ? 1 : 0, springs.paw));
    camera.set(withSpring(mood === 'snap' ? 1 : 0, springs.paw));
    ears.set(withSpring(mood === 'sad' ? 1 : 0, springs.settle));

    if (mood === 'wave') {
      const swing = (to: number) => withTiming(to, { duration: 170 });
      rightArm.set(
        withSequence(withSpring(-140, springs.paw), swing(-115), swing(-155), swing(-115), swing(-150), swing(-135)),
      );
    } else
      rightArm.set(withSpring(mood === 'peek' ? -120 : covering ? (mood === 'snap' ? -174 : -194) : 0, springs.paw));

    if (mood === 'sad') {
      tilt.set(
        withSequence(
          withTiming(-7, { duration: 90 }),
          withTiming(7, { duration: 120 }),
          withTiming(4, { duration: 120 }),
        ),
      );
    } else tilt.set(withSpring(mood === 'wave' ? -6 : mood === 'happy' ? 4 : 0, springs.settle));

    if (mood === 'snap')
      flash.set(withDelay(380, withSequence(withTiming(1, { duration: 50 }), withTiming(0, { duration: 320 }))));
    if (mood === 'happy') {
      const jump = withSequence(
        withTiming(-16, { duration: 170, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) }),
      );
      hop.set(withDelay(90, withSequence(jump, withDelay(110, jump))));
      const land = withSequence(
        withTiming(0.86, { duration: 90 }),
        withTiming(1.06, { duration: 130 }),
        withDelay(130, withTiming(0.9, { duration: 80 })),
      );
      squash.set(withSequence(land, land, withSpring(1, springs.pop)));
    }
  }, [mood, leftArm, rightArm, reach, camera, ears, tilt, flash, hop, squash]);

  const unit = size / 120;
  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: hop.get() * unit }, { scaleY: squash.get() }, { scaleX: 2 - squash.get() }],
  }));
  const tailStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tail.get()}deg` }] }));
  const headStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));
  const leftEar = useAnimatedStyle(() => ({ transform: [{ rotate: `${ears.get() * -38}deg` }] }));
  const rightEar = useAnimatedStyle(() => ({ transform: [{ rotate: `${ears.get() * 38}deg` }] }));
  const eyes = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.get() }] }));
  const leftArmStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reach.get() * -12 * unit }, { rotate: `${leftArm.get()}deg` }],
  }));
  const rightArmStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reach.get() * -12 * unit }, { rotate: `${rightArm.get()}deg` }],
  }));
  const cameraStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: camera.get() * -40 * unit }, { scale: 1 + camera.get() * 0.25 }],
  }));
  const flashStyle = useAnimatedStyle(() => ({
    opacity: flash.get(),
    transform: [{ scale: 0.6 + flash.get() * 0.6 }],
  }));

  const closed = mood === 'happy';
  return (
    <Animated.View style={[{ width: size, height: size }, styles.feet, body]}>
      <Part size={size} origin={[84, 102]} style={tailStyle}>
        <Path d={TAIL} stroke={edge} strokeWidth={12} strokeLinecap="round" fill="none" />
        <Path d={TAIL} stroke={catColors.fur} strokeWidth={9} strokeLinecap="round" fill="none" />
      </Part>
      <Part size={size}>
        <Path
          d="M60 54 C40 54 31 82 31 100 C31 108 37 111 46 111 H76 C85 111 91 108 91 100 C91 82 80 54 60 54 Z"
          fill={catColors.fur}
          stroke={edge}
          strokeWidth={1.5}
        />
      </Part>

      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [size * 0.5, size * 0.55, 0] }, headStyle]}>
        <Part size={size} origin={[46, 26]} style={leftEar}>
          <Ear d="M36 34 L35 9 Q35 6 38 8 L57 22 Z" inner="M41 28 L40 15 L50 23 Z" edge={edge} />
        </Part>
        <Part size={size} origin={[74, 26]} style={rightEar}>
          <Ear d="M84 34 L85 9 Q85 6 82 8 L63 22 Z" inner="M79 28 L80 15 L70 23 Z" edge={edge} />
        </Part>
        <Part size={size}>
          <Ellipse cx={60} cy={42} rx={28} ry={23.5} fill={catColors.fur} stroke={edge} strokeWidth={1.5} />
          {/* Hides the outline where the ears meet the head. */}
          <Path d="M40 27 L55 20.5 L53 30 Z M80 27 L65 20.5 L67 30 Z" fill={catColors.fur} />
          <Path d="M45 65 Q60 73 75 65" stroke={catColors.collar} strokeWidth={4} strokeLinecap="round" fill="none" />
          <Path
            d="M57.5 49.5 H62.5 L60 52.5 Z"
            fill={catColors.nose}
            stroke={catColors.nose}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <Path
            d={mood === 'sad' ? 'M55 58.5 Q60 54.5 65 58.5' : 'M60 53 Q57 58 53 55.5 M60 53 Q63 58 67 55.5'}
            stroke={catColors.whisker}
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M38 49 L24 46 M38 53 L25 55 M82 49 L96 46 M82 53 L95 55"
            stroke={catColors.whisker}
            strokeWidth={1.2}
            strokeLinecap="round"
          />
          {closed && (
            <Path
              d="M43 43 Q49 35 55 43 M65 43 Q71 35 77 43"
              stroke={catColors.eye}
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
            />
          )}
        </Part>
        {!closed && (
          <Part size={size} origin={[60, 41]} style={eyes}>
            <Eye x={49} sad={mood === 'sad'} />
            <Eye x={71} sad={mood === 'sad'} />
          </Part>
        )}
      </Animated.View>

      <Part size={size} origin={[60, 82]} style={cameraStyle}>
        <Rect x={51} y={76} width={18} height={15} rx={3} fill={catColors.camera} />
        <Rect x={54} y={73} width={6} height={4} rx={1} fill={catColors.camera} />
        <Circle cx={60} cy={83.5} r={5} fill={catColors.lens} />
        <Circle cx={58.5} cy={82} r={1.5} fill={catColors.camera} />
      </Part>
      <Part size={size} origin={[44, 78]} style={leftArmStyle}>
        <Arm x={44} edge={edge} />
      </Part>
      <Part size={size} origin={[76, 78]} style={rightArmStyle}>
        <Arm x={76} edge={edge} />
      </Part>
      <Part size={size} origin={[60, 40]} style={flashStyle}>
        <Path
          d="M60 12 L66 32 L86 24 L74 41 L92 50 L71 51 L74 72 L60 56 L46 72 L49 51 L28 50 L46 41 L34 24 L54 32 Z"
          fill="#FFFFFF"
        />
      </Part>
    </Animated.View>
  );
}

const TAIL = 'M84 102 C106 102 113 86 105 72 C101 65 94 69 97 75';

type PartProps = React.PropsWithChildren<{
  size: number;
  /** The joint this part turns around, in drawing units. */
  origin?: [number, number];
  style?: React.ComponentProps<typeof Animated.View>['style'];
}>;

/** One layer of the drawing. Every layer shares the same 120 by 120 grid. */
export function Part({ size, origin = [60, 60], style, children }: PartProps) {
  const unit = size / 120;
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { transformOrigin: [origin[0] * unit, origin[1] * unit, 0] }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 120 120" style={styles.drawing}>
        {children}
      </Svg>
    </Animated.View>
  );
}

function Ear({ d, inner, edge }: { d: string; inner: string; edge: string }) {
  return (
    <G>
      <Path d={d} fill={catColors.fur} stroke={edge} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d={inner} fill={catColors.ear} />
    </G>
  );
}

function Eye({ x, sad }: { x: number; sad: boolean }) {
  return (
    <G>
      <Ellipse cx={x} cy={41} rx={6.5} ry={7.5} fill={catColors.eye} />
      <Ellipse cx={x} cy={sad ? 43 : 41} rx={sad ? 3.6 : 2.8} ry={5.5} fill={catColors.fur} />
      <Circle cx={x + 1.6} cy={38.5} r={1.5} fill="#FFFFFF" />
      {sad && <Path d={x < 60 ? 'M41 39 L56 31 L41 31 Z' : 'M79 39 L64 31 L79 31 Z'} fill={catColors.fur} />}
    </G>
  );
}

function Arm({ x, edge }: { x: number; edge: string }) {
  return (
    <G>
      <Ellipse cx={x} cy={105} rx={8.5} ry={6.5} fill={catColors.fur} stroke={edge} strokeWidth={1.5} />
      <Path d={`M${x} 84 V102`} stroke={edge} strokeWidth={13} />
      <Path d={`M${x} 78 V104`} stroke={catColors.fur} strokeWidth={10.5} strokeLinecap="round" />
      <Path d={`M${x - 2} 106 v3 M${x + 2} 106 v3`} stroke={edge} strokeWidth={1} strokeLinecap="round" />
    </G>
  );
}

const styles = StyleSheet.create({
  feet: { transformOrigin: 'bottom' },
  drawing: { overflow: 'visible' },
});
