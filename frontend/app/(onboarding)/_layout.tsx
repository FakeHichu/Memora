import { Stack } from 'expo-router';
import React from 'react';
import { useAppTheme } from '@/providers/ThemeProvider';

export default function Layout() {
  const { colors } = useAppTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
