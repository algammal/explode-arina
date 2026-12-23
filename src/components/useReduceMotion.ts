import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True when the player asked the phone or computer for less movement: no shake, no flash. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub?.remove();
  }, []);
  return reduce;
}
