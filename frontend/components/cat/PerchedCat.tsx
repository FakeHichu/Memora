import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/constants/theme';
import { Cat, type CatMood } from './Cat';

const SIZE = 84;

/** Goes beside a page title, so the cat sits on the top edge of whatever comes next. */
export function PerchedCat({ mood }: { mood: CatMood }) {
  return (
    <View style={styles.perch}>
      <Cat mood={mood} size={SIZE} playful />
    </View>
  );
}

const styles = StyleSheet.create({
  // Crosses the gap under the title. The drawing has a little space below the paws, so add that too.
  perch: { alignSelf: 'flex-end', marginTop: -spacing.lg, marginBottom: -spacing.xl - SIZE * 0.07 },
});
