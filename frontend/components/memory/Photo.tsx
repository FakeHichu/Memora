import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { onPhoto, radius } from '@/constants/theme';
import { dateStamp } from '@/lib/format';
import { useAppTheme } from '@/providers/ThemeProvider';

type PhotoProps = {
  uri: string;
  createdAt: string;
  caption?: string;
  ratio?: number;
  small?: boolean;
  /** Moves the picture slowly inside its frame, from one size to another. */
  zoom?: { from: number; to: number; ms: number };
};

/**
 * A photo with the date burned into the corner, the way film cameras did it.
 * It develops as it loads, then the date lights up.
 */
export function Photo({ uri, createdAt, caption, ratio = 4 / 5, small, zoom }: PhotoProps) {
  const { colors } = useAppTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const developed = useSharedValue(0);
  const stamped = useSharedValue(0);
  const zoomed = useSharedValue(zoom?.from ?? 1);
  const target = zoom?.to ?? 1;
  const ms = zoom?.ms ?? 0;

  useEffect(() => {
    zoomed.set(withTiming(target, { duration: ms, easing: Easing.out(Easing.quad) }));
  }, [zoomed, target, ms]);

  const image = useAnimatedStyle(() => ({
    opacity: developed.get(),
    transform: [{ scale: (1.05 - developed.get() * 0.05) * zoomed.get() }],
  }));
  const stamp = useAnimatedStyle(() => ({ opacity: stamped.get() }));

  const develop = () => {
    developed.set(withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) }));
    stamped.set(withDelay(300, withTiming(1, { duration: 200 })));
  };

  return (
    <View style={[styles.frame, { aspectRatio: ratio, backgroundColor: colors.raised }]}>
      {uri && uri !== failedUri ? (
        <Animated.Image
          source={{ uri }}
          style={[styles.image, image]}
          resizeMode="cover"
          onLoad={develop}
          onError={() => setFailedUri(uri)}
          accessibilityLabel={caption || 'Photo'}
        />
      ) : (
        <Text style={[styles.missing, { color: colors.textMuted }]}>Photo unavailable</Text>
      )}
      <Animated.Text style={[styles.stamp, small && styles.stampSmall, stamp]}>{dateStamp(createdAt)}</Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: radius.photo, overflow: 'hidden', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  missing: { alignSelf: 'center', fontSize: 14 },
  stamp: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    color: onPhoto.stamp,
    textShadowColor: onPhoto.stampShadow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  stampSmall: { right: 6, bottom: 6, fontSize: 12, letterSpacing: 0 },
});
