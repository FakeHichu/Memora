import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Segmented } from '@/components/ui/Segmented';
import { useToast } from '@/components/ui/Toast';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { getReminder, setReminder } from '@/lib/reminder';
import { useStyles } from '@/providers/ThemeProvider';

const TIMES = [
  { value: 'off', label: 'Off' },
  { value: '13', label: '1 pm' },
  { value: '17', label: '5 pm' },
  { value: '20', label: '8 pm' },
];

/** One optional reminder a day, off until someone turns it on. */
export function ReminderSetting() {
  const styles = useStyles(createStyles);
  const showToast = useToast();
  const [value, setValue] = useState('off');

  useEffect(() => {
    getReminder()
      .then((hour) => setValue(hour === null ? 'off' : String(hour)))
      .catch(() => undefined);
  }, []);

  const change = async (next: string) => {
    const previous = value;
    setValue(next);
    try {
      await setReminder(next === 'off' ? null : Number(next));
    } catch (error) {
      setValue(previous);
      showToast(errorMessage(error), 'error');
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">
        Daily reminder
      </Text>
      <Segmented label="Daily reminder" options={TIMES} value={value} onChange={change} />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    section: { gap: spacing.md },
    heading: { ...typography.heading, color: colors.textPrimary },
  });
