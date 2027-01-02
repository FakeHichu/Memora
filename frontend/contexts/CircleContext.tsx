import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { ACTIVE_CIRCLE_KEY } from '@/lib/storage-keys';
import { supabase } from '@/lib/supabase/client';
import { refreshWidgets } from '@/lib/widgets';

const CACHE_KEY = 'memora.unified_circles_cache.v2';

export type Circle = {
  id: string;
  name: string;
  schoolName?: string | null;
  academicYear: number;
  joinCode?: string;
  memberCount: number;
  createdAt?: string;
};

type ClassRecord = {
  id: string;
  name: string;
  school_name?: string | null;
  academic_year: number;
  join_code?: string;
  member_count?: number;
  created_at?: string;
};

type NewCircle = { name: string; schoolName?: string; academicYear: number };

type CircleValue = {
  circles: Circle[];
  activeCircle: Circle | null;
  isLoading: boolean;
  error: string | null;
  refreshCircles: () => Promise<void>;
  selectCircle: (id: string) => Promise<void>;
  createCircle: (input: NewCircle) => Promise<Circle>;
  joinCircle: (code: string) => Promise<Circle>;
  leaveCircle: (id: string) => Promise<void>;
};

const CircleContext = createContext<CircleValue | null>(null);

const toCircle = (record: ClassRecord): Circle => ({
  id: record.id,
  name: record.name,
  schoolName: record.school_name,
  academicYear: record.academic_year,
  joinCode: record.join_code,
  memberCount: record.member_count ?? 1,
  createdAt: record.created_at,
});

/** Holds the circles someone belongs to and the one they are looking at. */
export function CircleProvider({ children }: React.PropsWithChildren) {
  const [circles, setCircles] = useState<Circle[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(supabase));
  const [error, setError] = useState<string | null>(null);

  const refreshCircles = useCallback(async () => {
    try {
      const { classes } = await api<{ classes: ClassRecord[] }>('/classes');
      const next = classes.map(toCircle);
      setCircles(next);
      setError(null);
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const selectCircle = useCallback(async (id: string) => {
    setActiveId(id);
    await AsyncStorage.setItem(ACTIVE_CIRCLE_KEY, id);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let userId: string | null | undefined;

    const start = async () => {
      const [cached, savedId] = await Promise.all([
        AsyncStorage.getItem(CACHE_KEY),
        AsyncStorage.getItem(ACTIVE_CIRCLE_KEY),
      ]);
      setActiveId(savedId);
      try {
        if (cached) setCircles(JSON.parse(cached));
      } catch {
        await AsyncStorage.removeItem(CACHE_KEY);
      }
      await refreshCircles();
    };

    const clear = async () => {
      setCircles([]);
      setActiveId(null);
      setIsLoading(false);
      await AsyncStorage.multiRemove([CACHE_KEY, ACTIVE_CIRCLE_KEY]);
      // Takes the circle's photo off the home screen.
      await refreshWidgets();
    };

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextId = session?.user.id ?? null;
      if (nextId === userId) return;
      const switched = Boolean(userId && nextId);
      userId = nextId;
      // Supabase holds a lock while this runs, so the work has to wait until it returns.
      setTimeout(async () => {
        if (!nextId || switched) await clear();
        if (nextId) await start();
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [refreshCircles]);

  const value = useMemo<CircleValue>(() => {
    const open = async (record: ClassRecord) => {
      await selectCircle(record.id);
      await refreshCircles();
      return toCircle(record);
    };
    return {
      circles,
      activeCircle: circles.find((circle) => circle.id === activeId) ?? circles[0] ?? null,
      isLoading,
      error,
      refreshCircles,
      selectCircle,
      createCircle: async (input) =>
        open((await api<{ class: ClassRecord }>('/classes', { method: 'POST', body: input })).class),
      joinCircle: async (code) =>
        open((await api<{ class: ClassRecord }>('/classes/join', { method: 'POST', body: { joinCode: code } })).class),
      leaveCircle: async (id) => {
        await api(`/classes/${id}/leave`, { method: 'DELETE' });
        await refreshCircles();
      },
    };
  }, [circles, activeId, isLoading, error, refreshCircles, selectCircle]);

  return <CircleContext.Provider value={value}>{children}</CircleContext.Provider>;
}

export function useCircles() {
  const value = useContext(CircleContext);
  if (!value) throw new Error('useCircles must be used inside CircleProvider.');
  return value;
}
