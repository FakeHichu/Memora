import { Link, type Href } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Cat, type CatMood } from '@/components/cat/Cat';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useStyles } from '@/providers/ThemeProvider';
import { HeartMark } from './HeartMark';
import { Screen } from './Screen';

type AuthScreenProps = React.PropsWithChildren<{
  title: string;
  message?: string;
  error?: string | null;
  mood?: CatMood;
  footer: { text: string; link: string; href: Href };
}>;

/** Shared frame for sign in, sign up and password reset. */
export function AuthScreen({ title, message, error, mood = 'sit', footer, children }: AuthScreenProps) {
  const styles = useStyles(createStyles);
  return (
    <Screen centered>
      <View style={styles.top}>
        <HeartMark />
        <Cat mood={mood} size={104} playful />
      </View>
      <View style={styles.heading}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {message && <Text style={styles.message}>{message}</Text>}
      </View>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {children}
      <View style={styles.footer}>
        <Text style={styles.message}>{footer.text}</Text>
        <Link href={footer.href} style={styles.link}>
          {footer.link}
        </Link>
      </View>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
    heading: { gap: spacing.xs, marginTop: -spacing.sm },
    title: { ...typography.display, color: colors.textPrimary },
    message: { ...typography.body, color: colors.textMuted },
    error: {
      ...typography.small,
      color: colors.error,
      backgroundColor: colors.errorSoft,
      borderRadius: radius.control,
      padding: spacing.md,
    },
    footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
    link: { ...typography.label, color: colors.accent, paddingVertical: spacing.md, paddingHorizontal: spacing.xs },
  });
