import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { applyRememberMe } from '@/lib/supabase/remember-me';

/** The current session, kept up to date. `isLoading` is true until it is known. */
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;

    const { data } = client.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next);
    });

    applyRememberMe()
      .then(() => client.auth.getSession())
      .then((result) => active && setSession(result.data.session))
      .catch(() => active && setSession(null))
      .finally(() => active && setIsLoading(false));

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return { session, user: session?.user ?? null, isLoading };
}
