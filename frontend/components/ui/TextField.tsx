import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  onRevealChange?: (revealed: boolean) => void;
};

/** A labelled input. Passwords get a show/hide button. */
export function TextField({
  label,
  error,
  hint,
  secureTextEntry,
  onRevealChange,
  multiline,
  style,
  ...input
}: TextFieldProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>
      <View style={[styles.box, focused && styles.focused, error ? styles.invalid : null]}>
        <TextInput
          {...input}
          multiline={multiline}
          secureTextEntry={secureTextEntry && !revealed}
          onFocus={(event) => {
            setFocused(true);
            input.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            input.onBlur?.(event);
          }}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          style={[styles.input, multiline && styles.multiline, style]}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => {
              setRevealed(!revealed);
              onRevealChange?.(!revealed);
            }}
            style={styles.reveal}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
          >
            <Text style={styles.revealText}>{revealed ? 'Hide' : 'Show'}</Text>
          </Pressable>
        )}
      </View>
      {error ? (
        <Animated.Text entering={FadeInUp.duration(180)} style={styles.error} accessibilityRole="alert">
          {error}
        </Animated.Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    field: { gap: spacing.sm },
    label: { ...typography.small, color: colors.textSecondary, fontWeight: '600' },
    labelFocused: { color: colors.accent },
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    focused: { borderColor: colors.accent },
    invalid: { borderColor: colors.error },
    input: {
      ...typography.body,
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      color: colors.textPrimary,
      outlineWidth: 0,
    },
    multiline: { minHeight: 96, textAlignVertical: 'top' },
    reveal: { minHeight: 44, paddingHorizontal: spacing.lg, justifyContent: 'center' },
    revealText: { ...typography.small, color: colors.accent, fontWeight: '600' },
    error: { ...typography.caption, color: colors.error },
    hint: { ...typography.caption, color: colors.textMuted },
  });
