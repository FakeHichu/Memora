import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { HeartMark } from '@/components/ui/HeartMark';
import { spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useAppTheme } from '@/providers/ThemeProvider';

/** Sends people to the feed or to sign-in as soon as their session is known. */
export default function Index() {
  const { colors } = useAppTheme();
  const { session, isLoading } = useAuth();
  if (!isLoading) return <Redirect href={session ? '/home' : '/login'} />;
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeartMark size={72} />
      <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
});
