import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './client';

const KEY = 'memora.remember_me.v1';

export const saveRememberMe = (value: boolean) =>
  AsyncStorage.setItem(KEY, String(value)).catch(() => undefined);

let launchCheck: Promise<void> | null = null;

/** Signs out once per app launch if the person asked not to be remembered. */
export function applyRememberMe(): Promise<void> {
  launchCheck ??= (async () => {
    const stored = await AsyncStorage.getItem(KEY).catch(() => null);
    if (stored === 'false') await supabase?.auth.signOut().catch(() => undefined);
  })();
  return launchCheck;
}

/** Google sign-in reloads the page on web. That is not a new launch, so keep the new session. */
export function skipRememberMeCheck() {
  launchCheck = Promise.resolve();
}
