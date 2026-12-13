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
  const [rememberMe, setRememberMe] = useState<boolean>(false);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isActive = true;

    // Check remember me preference and handle session accordingly
    const initializeAuth = async () => {
      const storedRememberMe = await AsyncStorage.getItem(rememberMeStorageKey);
      const shouldRemember = storedRememberMe !== 'false'; // Default to true
      
      setRememberMe(shouldRemember);
      
      // If user didn't want to be remembered, clear the session
      if (!shouldRemember) {
        await supabase.auth.signOut();
        setSession(null);
        setIsLoading(false);
        return;
      }

      // Otherwise load the session normally
      supabase.auth.getSession().then(({ data }) => {
        if (!isActive) return;
        setSession(data.session);
        setIsLoading(false);
      });
    };

    initializeAuth();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isActive) return;
      setSession(nextSession);
    });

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
    
    // Store remember me preference after successful login
    if (!error && data.session) {
      await AsyncStorage.setItem(rememberMeStorageKey, rememberMe.toString());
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
    
    // Clear remember me preference on sign out
    if (!rememberMe) {
      await AsyncStorage.removeItem(rememberMeStorageKey);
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
