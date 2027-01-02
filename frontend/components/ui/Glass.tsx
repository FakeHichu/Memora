import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { useAppTheme } from '@/providers/ThemeProvider';

/** Tint strengths keep main text above 4.5:1 over any photo. Android has no blur here, so it is nearly solid. */
const TINT = Platform.OS === 'android' ? 0.96 : 0.8;

/** Frosted backing for the tab bar, the only glass in the app. Fills its parent. */
export function Glass() {
  const { mode, colors } = useAppTheme();
  const solid = useReduceTransparency();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Platform.OS !== 'android' && !solid && <BlurView intensity={40} tint={mode} style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card, opacity: solid ? 1 : TINT }]} />
    </View>
  );
}
