import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Cat, type CatMood } from '@/components/cat/Cat';
import { spacing, typography, type ThemeColors } from '@/constants/theme';
import { useStyles } from '@/providers/ThemeProvider';
import { Button } from './Button';

type EmptyStateProps = {
  title: string;
  message: string;
  /** How the cat above the text feels about it. */
  mood?: CatMood;
  action?: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void };
};

/** Says what is missing or what went wrong, and what to do about it. */
export function EmptyState({ title, message, mood = 'sit', action, secondary }: EmptyStateProps) {
  const styles = useStyles(createStyles);
  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.container}>
      <View style={styles.cat}>
        <Cat mood={mood} size={112} playful />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {(action || secondary) && (
        <View style={styles.actions}>
          {action && <Button title={action.label} onPress={action.onPress} />}
          {secondary && <Button title={secondary.label} onPress={secondary.onPress} variant="secondary" />}
        </View>
      )}
    </Animated.View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { paddingVertical: spacing.lg, gap: spacing.sm },
    cat: { alignSelf: 'flex-start', marginLeft: -spacing.lg },
    title: { ...typography.title, color: colors.textPrimary },
    message: { ...typography.body, color: colors.textMuted },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md },
  });
