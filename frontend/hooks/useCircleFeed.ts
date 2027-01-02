import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/lib/api';
import { getCircleFeed, toggleHeart, withHeartToggled, type Memory } from '@/lib/memories';
import { supabase } from '@/lib/supabase/client';

type State = { circleId?: string; posts: Memory[]; error: string | null; loaded: boolean };

/** Loads a circle's photos when the screen opens and again when a classmate adds one. */
export function useCircleFeed(circleId?: string) {
  const [state, setState] = useState<State>({ posts: [], error: null, loaded: false });
  const latest = useRef<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    latest.current = circleId;
    if (!circleId) return;
    try {
      const posts = await getCircleFeed(circleId);
      // Ignore the answer if the person switched circles while it was loading.
      if (latest.current === circleId) setState({ circleId, posts, error: null, loaded: true });
    } catch (error) {
      if (latest.current !== circleId) return;
      setState((prev) => ({
        circleId,
        posts: prev.circleId === circleId ? prev.posts : [],
        error: errorMessage(error),
        loaded: true,
      }));
    }
  }, [circleId]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    if (!supabase || !circleId) return;
    const client = supabase;
    // Home and Circle can both be listening, and each needs a channel of its own.
    const channel = client
      .channel(`circle:${circleId}:${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'daily_posts', filter: `class_id=eq.${circleId}` },
        () => refresh(),
      )
      .subscribe();
    return () => {
      client.removeChannel(channel);
    };
  }, [circleId, refresh]);

  const flip = (id: string) =>
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => (post.id === id ? withHeartToggled(post) : post)),
    }));

  /** Shows the change at once and puts it back if saving fails. */
  const heart = async (id: string) => {
    flip(id);
    try {
      await toggleHeart(id);
    } catch (error) {
      flip(id);
      throw error;
    }
  };

  const isCurrent = state.circleId === circleId;
  return {
    posts: isCurrent ? state.posts : [],
    error: isCurrent ? state.error : null,
    isLoading: Boolean(circleId) && !(isCurrent && state.loaded),
    refresh,
    heart,
  };
}
