import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, spacing, springs, typography, type ThemeColors } from '@/constants/theme';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';
import { haptics } from '@/lib/haptics';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icons';
import { SlidingPill } from './SlidingPill';
import { Touchable } from './Touchable';

const TABS: { route: string; label: string; icon: IconName }[] = [
  { route: 'home', label: 'Home', icon: 'home' },
  { route: 'circle', label: 'Circle', icon: 'users' },
  { route: 'create', label: 'Add photo', icon: 'plus' },
  { route: 'memories', label: 'Memories', icon: 'picture' },
  { route: 'profile', label: 'Profile', icon: 'user' },
];
const PILL_WIDTH = 56;

/** Floating glass bar with one pill that slides to the open tab. The plus button never holds the pill. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  const { bottom } = useSafeAreaInsets();
  const [width, setWidth] = useState(0);

  const turn = useSharedValue(0);

  const current = state.routes[state.index]?.name;
  const index = TABS.findIndex((tab) => tab.route === current);
  const creating = current === 'create';

  useEffect(() => {
    turn.set(withSpring(creating ? 1 : 0, springs.pop));
  }, [creating, turn]);

  const plusStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 90}deg` }] }));

  return (
    <View style={[styles.area, { paddingBottom: Math.max(bottom, spacing.md) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        <Glass />
        <View
          style={styles.row}
          accessibilityRole="tablist"
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        >
          {width > 0 && !creating && (
            <SlidingPill index={index} slotWidth={width / TABS.length} width={PILL_WIDTH} style={styles.pill} />
          )}
          {TABS.map(({ route, label, icon }) => {
            const focused = current === route;
            const isCreate = route === 'create';
            const open = () => {
              const target = state.routes.find((item) => item.name === route);
              if (!target) return;
              haptics.select();
              const event = navigation.emit({ type: 'tabPress', target: target.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route);
            };
            return (
              <Touchable
                pressedScale={0.9}
                key={route}
                onPress={open}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                style={styles.tab}
              >
                {isCreate ? (
                  <View style={styles.create}>
                    <Animated.View style={plusStyle}>
                      <Icon name={icon} size={24} color={colors.onAccent} />
                    </Animated.View>
                  </View>
                ) : (
                  <>
                    <View style={styles.iconBox}>
                      <Icon name={icon} size={22} color={focused ? colors.accent : colors.textSecondary} />
                    </View>
                    <Text
                      style={[styles.label, focused && styles.labelFocused]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.3}
                    >
                      {label}
                    </Text>
                  </>
                )}
              </Touchable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    area: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md, alignItems: 'center' },
    bar: {
      width: '100%',
      maxWidth: 480,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    row: { height: 64, marginHorizontal: spacing.xs, flexDirection: 'row' },
    pill: {
      top: spacing.sm,
      height: 28,
      borderRadius: radius.round,
      backgroundColor: colors.accentSubtle,
    },
    tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
    iconBox: { height: 28, justifyContent: 'center' },
    label: { ...typography.caption, fontSize: 12, fontWeight: '500', color: colors.textPrimary },
    labelFocused: { fontWeight: '700' },
    create: {
      width: 48,
      height: 44,
      borderRadius: radius.control,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
  });
