import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { onPhoto, radius, springs, type ThemeColors } from '@/constants/theme';
import { useStyles } from '@/providers/ThemeProvider';

/** Camera frame with corner marks that pull in to focus. */
export function Viewfinder({ children }: React.PropsWithChildren) {
  const styles = useStyles(createStyles);
  const focus = useSharedValue(0);
  useEffect(() => {
    focus.set(withSpring(1, springs.settle));
  }, [focus]);
  const corners = useAnimatedStyle(() => ({ opacity: focus.get(), transform: [{ scale: 1.1 - focus.get() * 0.1 }] }));
  return (
    <View style={styles.frame}>
      <Animated.View style={[styles.corners, corners]} pointerEvents="none">
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />
      </Animated.View>
      {children}
    </View>
  );
}

/** A single white flash over the photo that was just chosen. */
export function Flash() {
  const light = useSharedValue(0.9);
  useEffect(() => {
    light.set(withTiming(0, { duration: 420 }));
  }, [light]);
  const style = useAnimatedStyle(() => ({ opacity: light.get() }));
  return <Animated.View style={[StyleSheet.absoluteFill, flash.light, style]} pointerEvents="none" />;
}

const flash = StyleSheet.create({ light: { backgroundColor: onPhoto.heart, borderRadius: radius.photo } });

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    frame: {
      aspectRatio: 4 / 3,
      borderRadius: radius.photo,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 40,
      backgroundColor: colors.card,
    },
    corners: { position: 'absolute', top: 16, left: 16, right: 16, bottom: 16 },
    corner: { position: 'absolute', width: 24, height: 24, borderColor: colors.textMuted },
    topLeft: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
    topRight: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
    bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
    bottomRight: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  });
