import type { User } from '@supabase/supabase-js';
import { supabase } from './client';

export const nameOf = (user: User): string =>
  user.user_metadata?.full_name ||
  user.user_metadata?.name ||
  user.user_metadata?.display_name ||
  user.email?.split('@')[0] ||
  'You';

/** Creates the profile row the first time someone signs in. Never blocks sign-in. */
export async function ensureProfile(user: User): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle();
    if (data) return;

    const base = (user.user_metadata?.username || user.email?.split('@')[0] || 'user')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    const row = {
      id: user.id,
      username: base,
      display_name: nameOf(user),
      avatar_path: user.user_metadata?.avatar_url || null,
    };
    const { error } = await supabase.from('profiles').insert(row);
    // 23505: someone already has this username.
    if (error?.code === '23505') {
      await supabase.from('profiles').insert({ ...row, username: `${base}_${user.id.slice(0, 6)}` });
    } else if (error) {
      console.warn('Could not create the profile:', error.message);
    }
  } catch (error) {
    console.warn('Could not check the profile:', error);
  }
}
