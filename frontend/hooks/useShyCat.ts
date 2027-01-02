import { useState } from 'react';
import type { CatMood } from '@/components/cat/Cat';

/** The cat covers its eyes while someone types a password, and peeks if they choose to show it. */
export function useShyCat(failed: boolean) {
  const [typing, setTyping] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const mood: CatMood = revealed ? 'peek' : typing ? 'shy' : failed ? 'sad' : 'sit';
  return {
    mood,
    passwordProps: { onFocus: () => setTyping(true), onBlur: () => setTyping(false), onRevealChange: setRevealed },
  };
}
