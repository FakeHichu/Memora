import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useScrollViewOffset,
  useAnimatedRef,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useAppTheme, useStyles } from '@/providers/ThemeProvider';
import { IconButton } from './Button';

const BAR = 52;

type ScreenProps = React.PropsWithChildren<{
  title?: string;
  subtitle?: string;
  /** Shows a back button that returns to `back` when there is no earlier screen. */
  back?: '/home' | '/login' | '/profile' | '/circle';
  /** Sits on the right of the title, or in the top bar when there is no title. */
  action?: React.ReactNode;
  /** Leaves room for the tab bar. */
  tabs?: boolean;
  centered?: boolean;
  onRefresh?: () => Promise<unknown>;
}>;

/**
 * Page frame shared by every screen: safe areas, readable width, title and pull to refresh.
 * As the page scrolls, the large title gives way to a small one on a solid bar.
 */
export function Screen({ title, subtitle, back, action, tabs, centered, onRefresh, children }: ScreenProps) {
  const { colors } = useAppTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollViewOffset(scroll);

  const refresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };

  const top = insets.top + (back ? BAR : spacing.xl);
  const bottom = insets.bottom + (tabs ? layout.tabBar + spacing.xxxl : spacing.xxl);

  const backing = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [4, 36], [0, 1], Extrapolation.CLAMP),
  }));
  const smallTitle = useAnimatedStyle(() => {
    const shown = interpolate(offset.get(), [32, 64], [0, 1], Extrapolation.CLAMP);
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 10 }] };
  });
  const largeTitle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [0, 56], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.ScrollView
          ref={scroll}
          contentContainerStyle={[
            styles.content,
            { paddingTop: top, paddingBottom: bottom },
            centered && styles.centered,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh && (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refresh}
                tintColor={colors.accent}
                progressViewOffset={insets.top}
              />
            )
          }
        >
          {title && (
            <Animated.View style={[styles.header, largeTitle]}>
              <View style={styles.titles}>
                <Text style={styles.title} accessibilityRole="header">
                  {title}
                </Text>
                {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
              </View>
              {action}
            </Animated.View>
          )}
          {children}
        </Animated.ScrollView>
      </KeyboardAvoidingView>

      {(title || back) && (
        <View style={[styles.bar, { paddingTop: insets.top, height: insets.top + BAR }]} pointerEvents="box-none">
          <Animated.View style={[StyleSheet.absoluteFill, styles.barBacking, backing]} pointerEvents="none" />
          <View style={styles.barRow} pointerEvents="box-none">
            {title && (
              // The large title already names the page for screen readers.
              <Animated.Text
                style={[styles.smallTitle, smallTitle]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                aria-hidden
                pointerEvents="none"
              >
                {title}
              </Animated.Text>
            )}
            {back && (
              <IconButton
                icon="arrow-left"
                label="Back"
                onPress={() => (router.canGoBack() ? router.back() : router.replace(back))}
              />
            )}
            {!title && action}
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.background },
    content: {
      width: '100%',
      maxWidth: layout.maxWidth,
      alignSelf: 'center',
      paddingHorizontal: layout.gutter,
      gap: spacing.xl,
    },
    centered: { flexGrow: 1, justifyContent: 'center' },
    header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
    titles: { flex: 1, gap: spacing.xs },
    title: { ...typography.display, color: colors.textPrimary },
    subtitle: { ...typography.body, color: colors.textMuted },
    bar: { position: 'absolute', top: 0, left: 0, right: 0 },
    barBacking: { backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.border },
    barRow: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxWidth,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.sm,
    },
    smallTitle: {
      ...typography.heading,
      position: 'absolute',
      left: 64,
      right: 64,
      textAlign: 'center',
      color: colors.textPrimary,
    },
  });
