import React from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, LayoutAnimationConfig } from 'react-native-reanimated';

/** A count that rolls to its new value. It stays still the first time it appears. */
export function RollingNumber({ value, style }: { value: number; style?: StyleProp<TextStyle> }) {
  return (
    <LayoutAnimationConfig skipEntering>
      <View style={styles.window}>
        <Animated.Text key={value} entering={FadeInDown.duration(180)} exiting={FadeOutUp.duration(120)} style={style}>
          {value}
        </Animated.Text>
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({ window: { overflow: 'hidden' } });
