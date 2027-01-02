import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import type { Circle } from '@/contexts/CircleContext';
import { count } from '@/lib/format';
import { rangeOf, throwbackDays } from '@/lib/lookback';
import { getCircleFeed, type Memory } from '@/lib/memories';
import { PrintCard } from './PrintCard';

type Throwback = { label: string; day: string; photos: Memory[] };

/** Photos from this day a year, month or week ago. Shows nothing when there are none. */
export function LookBackCard({ circle }: { circle: Circle }) {
  const [found, setFound] = useState<Throwback | null>(null);
  const { id, createdAt } = circle;

  useEffect(() => {
    let active = true;
    const find = async () => {
      for (const { label, day } of throwbackDays()) {
        const range = rangeOf(day);
        if (createdAt && new Date(createdAt) >= new Date(range.to)) continue;
        const photos = await getCircleFeed(id, range);
        if (photos.length) return { label, day, photos };
      }
      return null;
    };
    find()
      .then((result) => active && setFound(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id, createdAt]);

  if (!found) return null;
  const { label, day, photos } = found;
  return (
    <Animated.View entering={FadeIn.duration(250)}>
      <PrintCard
        title={label}
        detail={count(photos.length, 'photo')}
        uris={photos.map((photo) => photo.uri)}
        onPress={() => router.push(`/calendar?day=${day}`)}
      />
    </Animated.View>
  );
}
