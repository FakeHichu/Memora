import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

/** One suggestion a day, the same for everyone. Stays empty if it cannot load, because it is only a nudge. */
export function useDailyIdea(enabled: boolean): string | null {
  const [idea, setIdea] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api<{ prompt: { prompt_text: string } }>('/prompts/today')
      .then(({ prompt }) => active && setIdea(prompt?.prompt_text ?? null))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enabled]);
  return idea;
}
