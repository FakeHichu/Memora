import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Follows the iPhone setting that asks apps to drop see-through surfaces. Always false elsewhere. */
export function useReduceTransparency(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled?.().then(setReduced, () => undefined);
    const listener = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduced);
    return () => listener?.remove();
  }, []);
  return reduced;
}
