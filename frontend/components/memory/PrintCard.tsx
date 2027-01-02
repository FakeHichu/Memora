import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Touchable } from '@/components/ui/Touchable';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useStyles } from '@/providers/ThemeProvider';
import { PrintStack } from './PrintStack';

type PrintCardProps = { title: string; detail: string; uris: string[]; onPress: () => void };

/** A way into older photos, with a few of them fanned out as prints. */
export function PrintCard({ title, detail, uris, onPress }: PrintCardProps) {
  const styles = useStyles(createStyles);
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      style={styles.card}
    >
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <PrintStack uris={uris} size={84} />
    </Touchable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      minHeight: 128,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingLeft: spacing.lg,
      paddingRight: spacing.sm,
      paddingVertical: spacing.sm,
      borderRadius: radius.card,
      backgroundColor: colors.card,
    },
    text: { flex: 1, gap: spacing.xs },
    title: { ...typography.heading, color: colors.textPrimary },
    detail: { ...typography.small, color: colors.textMuted },
  });
