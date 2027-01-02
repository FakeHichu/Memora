import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Photo } from '@/components/memory/Photo';
import { PrintStack } from '@/components/memory/PrintStack';
import { NoCircle } from '@/components/NoCircle';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { layout, radius, spacing, typography, type ThemeColors } from '@/constants/theme';
import { useCircles } from '@/contexts/CircleContext';
import { useCountUp } from '@/hooks/useCountUp';
import { usePhotosBetween } from '@/hooks/usePhotosBetween';
import { count } from '@/lib/format';
import { isMonth, monthKey, monthTitle, rangeOf, recapOf } from '@/lib/lookback';
import type { Memory } from '@/lib/memories';
import { useStyles } from '@/providers/ThemeProvider';

const SLIDE_MS = 4000;
const DRIFT = { from: 1, to: 1.1, ms: SLIDE_MS + 500 };
const close = () => (router.canGoBack() ? router.back() : router.replace('/circle'));

/** A month played as a short slideshow: the totals, then its most hearted photos in order. */
export default function RecapScreen() {
  const params = useLocalSearchParams<{ month: string }>();
  const month = isMonth(params.month) ? params.month : monthKey(new Date());
  const { activeCircle, isLoading: loadingCircles } = useCircles();
  const range = rangeOf(month);
  const { photos, error, refresh } = usePhotosBetween(activeCircle?.id, range.from, range.to);

  if (photos?.length && activeCircle) return <Player month={month} circleName={activeCircle.name} photos={photos} />;
  return (
    <Screen back="/circle" title={monthTitle(month)}>
      {!activeCircle && !loadingCircles ? (
        <NoCircle />
      ) : error ? (
        <EmptyState
          title="This month did not load"
          mood="sad"
          message={error}
          action={{ label: 'Try again', onPress: refresh }}
        />
      ) : photos ? (
        <EmptyState
          title="Nothing to play"
          message="Nobody added a photo that month."
          action={{ label: 'Open calendar', onPress: () => router.replace('/calendar') }}
        />
      ) : (
        <Loading />
      )}
    </Screen>
  );
}

type PlayerProps = { month: string; circleName: string; photos: Memory[] };

function Player({ month, circleName, photos }: PlayerProps) {
  const styles = useStyles(createStyles);
  const still = useReducedMotion();
  const [{ picks, people, days }] = useState(() => recapOf(photos));
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(!still);
  const progress = useSharedValue(0);
  const last = picks.length;

  useEffect(() => {
    progress.set(0);
    if (!playing) return;
    progress.set(withTiming(1, { duration: SLIDE_MS, easing: Easing.linear }));
    const timer = setTimeout(() => (index < last ? setIndex(index + 1) : setPlaying(false)), SLIDE_MS);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [index, playing, last, progress]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  const step = (by: number) => setIndex((current) => Math.min(last, Math.max(0, current + by)));
  const cover = [...picks]
    .sort((a, b) => a.hearts - b.hearts)
    .slice(-3)
    .map((pick) => pick.uri);
  const photo = index > 0 ? picks[index - 1] : null;
  const ended = index === last && !playing;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.page}>
        <View style={styles.bars} accessibilityLabel={`${index + 1} of ${last + 1}`}>
          {Array.from({ length: last + 1 }, (_, bar) => (
            <View key={bar} style={styles.bar}>
              {bar < index || (bar === index && !playing) ? (
                <View style={styles.done} />
              ) : bar === index ? (
                <Animated.View style={[styles.done, fill]} />
              ) : null}
            </View>
          ))}
        </View>
        <View style={styles.top}>
          <Text style={styles.circle} numberOfLines={1}>
            {circleName}
          </Text>
          <IconButton icon="close" label="Close" onPress={close} />
        </View>

        <View style={styles.stage}>
          {photo ? (
            <Animated.View key={photo.id} entering={FadeIn.duration(300)} style={styles.slide}>
              <Photo uri={photo.uri} createdAt={photo.createdAt} caption={photo.caption} zoom={DRIFT} />
              <Text style={styles.author}>{photo.authorName}</Text>
              {photo.caption ? (
                <Text style={styles.caption} numberOfLines={2}>
                  {photo.caption}
                </Text>
              ) : null}
            </Animated.View>
          ) : (
            <Animated.View entering={FadeIn.duration(300)} style={styles.slide}>
              <PrintStack uris={cover} size={180} />
              <Text style={styles.title} accessibilityRole="header">
                {monthTitle(month)}
              </Text>
              <Totals photos={photos.length} people={people} days={days} />
            </Animated.View>
          )}
          <Pressable
            style={[styles.side, styles.left]}
            onPress={() => step(-1)}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
          />
          <Pressable
            style={[styles.side, styles.right]}
            onPress={() => step(1)}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
          />
        </View>

        <Button
          title={ended ? 'Play again' : playing ? 'Pause' : 'Play'}
          variant="secondary"
          onPress={() => {
            if (ended) setIndex(0);
            setPlaying(!playing);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

function Totals({ photos, people, days }: { photos: number; people: number; days: number }) {
  const styles = useStyles(createStyles);
  const shown = useCountUp(photos);
  return (
    <View
      accessible
      accessibilityLabel={`${count(photos, 'photo')} from ${count(people, 'person', 'people')} over ${count(days, 'day')}`}
    >
      <Text style={styles.total}>{count(shown, 'photo')}</Text>
      <Text style={styles.detail}>
        from {count(people, 'person', 'people')} over {count(days, 'day')}
      </Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: layout.gutter, gap: spacing.md },
    bars: { flexDirection: 'row', gap: spacing.xs },
    bar: { flex: 1, height: 4, borderRadius: radius.round, overflow: 'hidden', backgroundColor: colors.raised },
    done: { height: '100%', width: '100%', borderRadius: radius.round, backgroundColor: colors.accent },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    circle: { ...typography.label, flex: 1, color: colors.textMuted },
    stage: { flex: 1, justifyContent: 'center' },
    slide: { gap: spacing.sm },
    title: { ...typography.display, color: colors.textPrimary, marginTop: spacing.lg },
    total: { ...typography.title, color: colors.textSecondary },
    detail: { ...typography.body, color: colors.textMuted },
    author: { ...typography.label, color: colors.textPrimary, marginTop: spacing.xs },
    caption: { ...typography.body, color: colors.textSecondary },
    side: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
    left: { left: 0 },
    right: { right: 0 },
  });
