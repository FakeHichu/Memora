import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { PhotoGrid } from '@/components/memory/PhotoGrid';
import { NoCircle } from '@/components/NoCircle';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { GridSkeleton } from '@/components/ui/Skeleton';
import { Touchable } from '@/components/ui/Touchable';
import { onPhoto, radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { usePhotosBetween } from '@/hooks/usePhotosBetween';
import { count } from '@/lib/format';
import { calendarCells, dayTitle, groupByDay, isDay, monthKey, monthTitle, rangeOf, shiftMonth } from '@/lib/lookback';
import { useStyles } from '@/providers/ThemeProvider';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** A month of the circle's photos. Each day shows one of its photos, and tapping it shows the rest. */
export default function CalendarScreen() {
  const styles = useStyles(createStyles);
  const { day: linked } = useLocalSearchParams<{ day?: string }>();
  const { activeCircle } = useCircles();
  const thisMonth = monthKey(new Date());
  const startDay = linked && isDay(linked) ? linked : null;
  const [month, setMonth] = useState(startDay?.slice(0, 7) ?? thisMonth);
  const [direction, setDirection] = useState(0);
  const [picked, setPicked] = useState<string | null>(startDay);
  const range = rangeOf(month);
  const { photos, error, isLoading, refresh } = usePhotosBetween(activeCircle?.id, range.from, range.to);

  if (!activeCircle) {
    return (
      <Screen back="/circle" title="Calendar">
        <NoCircle />
      </Screen>
    );
  }

  const days = groupByDay(photos ?? []);
  // Without a choice, open the latest day that has photos.
  const selected = picked ?? [...days.keys()].sort().pop() ?? null;
  const shown = selected ? (days.get(selected) ?? []) : [];
  const firstMonth = activeCircle.createdAt ? monthKey(new Date(activeCircle.createdAt)) : null;

  const move = (by: number) => {
    setMonth(shiftMonth(month, by));
    setPicked(null);
    setDirection(by);
  };
  const canGoBack = firstMonth === null || month > firstMonth;
  const canGoOn = month < thisMonth;
  const entering = direction === 0 ? undefined : (direction > 0 ? FadeInRight : FadeInLeft).duration(220);

  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-24, 24])
    .failOffsetY([-16, 16])
    .onEnd(({ translationX }) => {
      if (translationX > 48 && canGoBack) move(-1);
      if (translationX < -48 && canGoOn) move(1);
    });

  return (
    <Screen back="/circle" title="Calendar" subtitle={activeCircle.name} onRefresh={refresh}>
      <View style={styles.bar}>
        <IconButton icon="arrow-left" label="Earlier month" onPress={() => move(-1)} disabled={!canGoBack} />
        <Text style={styles.month} accessibilityRole="header" accessibilityLiveRegion="polite">
          {monthTitle(month)}
        </Text>
        <View style={styles.flip}>
          <IconButton icon="arrow-left" label="Later month" onPress={() => move(1)} disabled={!canGoOn} />
        </View>
      </View>

      <GestureDetector gesture={swipe}>
        <Animated.View key={month} entering={entering} style={styles.grid}>
          {WEEKDAYS.map((name) => (
            <Text key={name} style={styles.weekday}>
              {name}
            </Text>
          ))}
          {calendarCells(month).map((number, index) => {
            if (number === null) return <View key={`gap${index}`} style={styles.cell} />;
            const key = `${month}-${String(number).padStart(2, '0')}`;
            const dayPhotos = days.get(key);
            if (!dayPhotos) {
              return (
                <View key={key} style={styles.cell}>
                  <View style={styles.day}>
                    <Text style={styles.emptyNumber}>{number}</Text>
                  </View>
                </View>
              );
            }
            return (
              <Touchable
                key={key}
                pressedScale={0.9}
                onPress={() => setPicked(key)}
                accessibilityRole="button"
                accessibilityLabel={`${dayTitle(key)}, ${count(dayPhotos.length, 'photo')}`}
                accessibilityState={{ selected: key === selected }}
                style={styles.cell}
              >
                <View style={[styles.day, styles.filled, key === selected && styles.selected]}>
                  {dayPhotos[0].uri ? <Image source={{ uri: dayPhotos[0].uri }} style={styles.image} /> : null}
                  <View style={styles.shade} />
                  <Text style={styles.number}>{number}</Text>
                </View>
              </Touchable>
            );
          })}
        </Animated.View>
      </GestureDetector>

      {error ? (
        <EmptyState
          title="This month did not load"
          mood="sad"
          message={error}
          action={{ label: 'Try again', onPress: refresh }}
        />
      ) : isLoading ? (
        <GridSkeleton />
      ) : !days.size ? (
        <Text style={styles.note}>No photos in {monthTitle(month)}.</Text>
      ) : (
        <>
          {selected && (
            <View style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">
                {dayTitle(selected)}
              </Text>
              {shown.length ? <PhotoGrid memories={shown} /> : <Text style={styles.note}>No photos that day.</Text>}
            </View>
          )}
          <Button
            title={`Play ${monthTitle(month)}`}
            variant="secondary"
            onPress={() => router.push(`/recap/${month}`)}
          />
        </>
      )}
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    flip: { transform: [{ scaleX: -1 }] },
    month: { ...typography.heading, color: colors.textPrimary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -spacing.xs / 2, marginTop: -spacing.md },
    weekday: {
      ...typography.caption,
      width: '14.285%',
      textAlign: 'center',
      color: colors.textMuted,
      paddingBottom: spacing.xs,
    },
    cell: { width: '14.285%', aspectRatio: 1, padding: spacing.xs / 2 },
    day: { flex: 1, borderRadius: radius.photo, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    filled: { backgroundColor: colors.raised, borderWidth: 2, borderColor: 'transparent' },
    selected: { borderColor: colors.accent },
    image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    shade: { ...StyleSheet.absoluteFill, backgroundColor: onPhoto.scrim, opacity: 0.5 },
    number: { ...typography.label, color: onPhoto.heart, fontVariant: ['tabular-nums'] },
    emptyNumber: { ...typography.small, color: colors.textMuted, fontVariant: ['tabular-nums'] },
    section: { gap: spacing.md },
    heading: { ...typography.heading, color: colors.textPrimary },
    note: { ...typography.body, color: colors.textMuted },
  });
