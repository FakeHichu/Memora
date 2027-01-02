import { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/** Counts from zero to a total once. Shows the total straight away with reduced motion. */
export function useCountUp(total: number, ms = 900): number {
  const still = useReducedMotion();
  const [shown, setShown] = useState(still ? total : 0);
  useEffect(() => {
    if (still) return;
    const start = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const t = Math.min(1, (Date.now() - start) / ms);
      setShown(Math.round(total * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [total, ms, still]);
  return still ? total : shown;
}
