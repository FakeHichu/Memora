import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { haptics } from '@/lib/haptics';
import { useStyles } from '@/providers/ThemeProvider';
import { SlidingPill } from './SlidingPill';

type SegmentedProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** A choice between a few short options. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const styles = useStyles(createStyles);
  const [width, setWidth] = useState(0);
  const slot = width / options.length;
  return (
    <View style={styles.frame} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <View style={styles.track} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <SlidingPill
            index={options.findIndex((option) => option.value === value)}
            slotWidth={slot}
            width={slot}
            style={styles.pill}
          />
        )}
        {options.map((option) => (
          <Pressable
            key={option.value}
            onPress={() => {
              haptics.select();
              onChange(option.value);
            }}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: option.value === value }}
            style={styles.option}
          >
            <Text style={[styles.text, option.value === value && styles.textSelected]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    frame: { padding: spacing.xs, borderRadius: radius.card, backgroundColor: colors.card },
    track: { flexDirection: 'row' },
    pill: { top: 0, bottom: 0, borderRadius: radius.control, backgroundColor: colors.accentSubtle },
    option: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    text: { ...typography.label, color: colors.textMuted },
    textSelected: { color: colors.textPrimary },
  });
