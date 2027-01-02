import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';
import { Icon, type IconName } from './Icons';

/** A titled group of rows in one card. */
export function List({ title, children }: React.PropsWithChildren<{ title?: string }>) {
  const styles = useStyles(createStyles);
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.section}>
      {title && (
        <Text style={styles.heading} accessibilityRole="header">
          {title}
        </Text>
      )}
      <View style={styles.card}>
        {rows.map((row, index) => (
          <View key={index} style={index > 0 && styles.divided}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

type RowProps = {
  label: string;
  detail?: string;
  icon?: IconName;
  leading?: React.ReactNode;
  value?: string;
  /** Set on rows that are options to choose between. */
  selected?: boolean;
  destructive?: boolean;
  onPress?: () => void;
};

export function Row({ label, detail, icon, leading, value, selected, destructive, onPress }: RowProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  const color = destructive ? colors.error : colors.textPrimary;
  const content = (
    <>
      {icon ? <Icon name={icon} color={destructive ? colors.error : colors.textMuted} /> : leading}
      <View style={styles.text}>
        <Text style={[styles.label, { color }]} numberOfLines={1}>
          {label}
        </Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      {value && <Text style={styles.detail}>{value}</Text>}
      {selected && <Animated.View entering={ZoomIn.springify()} exiting={ZoomOut.duration(120)} style={styles.dot} />}
      {onPress && !destructive && selected === undefined && (
        <Icon name="chevron-right" size={16} color={colors.textMuted} />
      )}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[label, detail, value].filter(Boolean).join(', ')}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    section: { gap: spacing.md },
    heading: { ...typography.heading, color: colors.textPrimary },
    card: { backgroundColor: colors.card, borderRadius: radius.card, overflow: 'hidden' },
    divided: { borderTopWidth: 1, borderTopColor: colors.border },
    row: {
      minHeight: 56,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    pressed: { backgroundColor: colors.raised },
    text: { flex: 1, minWidth: 0 },
    label: typography.label,
    detail: { ...typography.small, color: colors.textMuted },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  });
