import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '@/providers/ThemeProvider';

interface SocialAuthButtonsProps {
  onGooglePress?: () => void;
  isGoogleLoading?: boolean;
  disabled?: boolean;
  dividerText?: string;
}

export function SocialAuthButtons({
  onGooglePress,
  isGoogleLoading = false,
  disabled = false,
  dividerText = 'or continue with',
}: SocialAuthButtonsProps) {
  const { colors, mode } = useAppTheme();
  const isDark = mode === 'dark';

  return (
    <View style={styles.container}>
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <Text style={[styles.dividerText, { color: colors.textMuted }]}>{dividerText}</Text>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>
      <Pressable
        style={({ pressed }) => [
          styles.googleButton,
          { backgroundColor: isDark ? colors.surface1 : '#FFFFFF', borderColor: colors.border },
          pressed && !disabled && styles.pressed,
          (disabled || isGoogleLoading) && styles.disabled,
        ]}
        onPress={onGooglePress}
        disabled={disabled || isGoogleLoading}
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
      >
        {isGoogleLoading ? (
          <ActivityIndicator size="small" color={colors.textPrimary} />
        ) : (
          <Svg width="20" height="20" viewBox="0 0 24 24" accessibilityLabel="Google">
            <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
            <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
          </Svg>
        )}
        <Text style={[styles.googleText, { color: colors.textPrimary }]}>
          {isGoogleLoading ? 'Connecting to Google…' : 'Continue with Google'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', marginVertical: 8 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 13, fontWeight: '500' },
  googleButton: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  googleText: { fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.6 },
});
