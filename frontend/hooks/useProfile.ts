import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase/client';
import { nameOf } from '@/lib/supabase/profile';

type ProfileRow = { username: string; display_name: string | null; avatar_path: string | null };

/** The signed-in person's name, username and picture. */
export function useProfile() {
  const { user, isLoading } = useAuth();
  const [row, setRow] = useState<ProfileRow | null>(null);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('username, display_name, avatar_path')
      .eq('id', user.id)
      .maybeSingle();
    if (error) console.warn('Could not load the profile:', error.message);
    setRow(data);
    setLoaded(true);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return {
    user,
    isLoading: isLoading || Boolean(user && !loaded),
    name: row?.display_name || (user ? nameOf(user) : ''),
    username: row?.username ?? '',
    avatar: row?.avatar_path || (user?.user_metadata?.avatar_url as string | undefined) || null,
    refresh,
  };
}
