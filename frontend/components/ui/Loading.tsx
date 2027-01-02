import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WalkingCat } from '@/components/cat/WalkingCat';
import { spacing } from '@/constants/theme';

export function Loading() {
  return (
    <View style={styles.area} accessibilityRole="progressbar" accessibilityLabel="Loading">
      <WalkingCat />
    </View>
  );
}

const styles = StyleSheet.create({ area: { alignItems: 'center', paddingVertical: spacing.xxxl } });
