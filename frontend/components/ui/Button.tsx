import React from 'react';
import { ActivityIndicator, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';
import { Icon, type IconName } from './Icons';
import { Touchable } from './Touchable';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'destructive';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style }: ButtonProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  const inactive = disabled || loading;
  const color = {
    primary: colors.onAccent,
    secondary: colors.textPrimary,
    quiet: colors.accent,
    destructive: colors.error,
  }[variant];

  return (
    <Touchable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={[styles.base, styles[variant], disabled && !loading && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} size={18} color={color} />}
          <Text style={[styles.label, { color }]}>{title}</Text>
        </>
      )}
    </Touchable>
  );
}

type IconButtonProps = { icon: IconName; label: string; onPress: () => void; color?: string; disabled?: boolean };

export function IconButton({ icon, label, onPress, color, disabled }: IconButtonProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  return (
    <Touchable
      pressedScale={0.85}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.icon, disabled && styles.disabled]}
    >
      <Icon name={icon} color={color ?? colors.textPrimary} />
    </Touchable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    base: {
      minHeight: 48,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.control,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    primary: { backgroundColor: colors.accent },
    secondary: { backgroundColor: colors.raised },
    quiet: {},
    destructive: { backgroundColor: colors.errorSoft },
    label: typography.label,
    disabled: { opacity: 0.45 },
    icon: { width: 44, height: 44, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  });
