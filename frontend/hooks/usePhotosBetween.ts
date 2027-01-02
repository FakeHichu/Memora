import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { errorMessage } from '@/lib/api';
import { getCircleFeed, type Memory } from '@/lib/memories';

type State = { key: string; photos: Memory[]; error: string | null };

/** Every photo a circle shared between two moments. */
export function usePhotosBetween(circleId: string | undefined, from: string, to: string) {
  const key = `${circleId}|${from}|${to}`;
  const latest = useRef(key);
  const [state, setState] = useState<State | null>(null);

  const refresh = useCallback(async () => {
    latest.current = key;
    if (!circleId) return;
    let next: State;
    try {
      next = { key, photos: await getCircleFeed(circleId, { from, to }), error: null };
    } catch (error) {
      next = { key, photos: [], error: errorMessage(error) };
    }
    // Ignore the answer if another range was asked for meanwhile.
    if (latest.current === key) setState(next);
  }, [circleId, from, to, key]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const current = state?.key === key ? state : null;
  return {
    photos: current?.photos ?? null,
    error: current?.error ?? null,
    isLoading: Boolean(circleId) && !current,
    refresh,
  };
}
