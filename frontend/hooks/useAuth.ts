import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase/client';
import {
  signInWithGoogle as authSignInWithGoogle,
  signUpWithEmail as authSignUpWithEmail,
} from '@/lib/supabase/auth';

const rememberMeStorageKey = 'memora.remember_me.v1';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(!!supabase);
  const [rememberMe, setRememberMe] = useState<boolean>(true);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const client = supabase;
    let isActive = true;
    let receivedFreshSignIn = false;

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!isActive) return;
      if (event === 'SIGNED_IN') {
        receivedFreshSignIn = true;
      }
      setSession(nextSession);
    });

    const initializeAuth = async () => {
      try {
        const storedRememberMe = await AsyncStorage.getItem(rememberMeStorageKey).catch(
          () => null,
        );
        const shouldRemember = storedRememberMe !== 'false'; // Default to true

        if (!isActive) return;
        setRememberMe(shouldRemember);

        // Do not wipe a session that was just established by an in-progress OAuth flow
        if (!shouldRemember && !receivedFreshSignIn) {
          await client.auth.signOut().catch(() => undefined);
          if (!isActive) return;
          setSession(null);
          return;
        }

        const { data } = await client.auth.getSession();
        if (!isActive) return;
        setSession(data.session);
      } catch {
        if (isActive) {
          setSession(null);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      isActive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const setRememberMeState = (value: boolean) => {
    setRememberMe(value);
    AsyncStorage.setItem(rememberMeStorageKey, value.toString()).catch(() => undefined);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const supa = supabase!;
    const { data, error } = await supa.auth.signInWithPassword({ email, password });

    if (!error && data.session) {
      await AsyncStorage.setItem(rememberMeStorageKey, rememberMe.toString()).catch(
        () => undefined,
      );
    }

    return { data, error };
  };

  const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
    return authSignUpWithEmail(email, password, displayName);
  };

  const signInWithGoogle = async () => {
    return authSignInWithGoogle();
  };

  const signOut = async () => {
    const supa = supabase!;
    const { error } = await supa.auth.signOut();
    setSession(null);

    if (!rememberMe) {
      await AsyncStorage.removeItem(rememberMeStorageKey).catch(() => undefined);
    }

    return { error };
  };

  return {
    session,
    isLoading,
    rememberMe,
    setRememberMe: setRememberMeState,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
  };
}
