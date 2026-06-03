import { useCallback } from 'react';

export type HapticPattern = 'tap' | 'toggle' | 'select' | 'open' | 'close' | 'success';

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 18,
  toggle: 24,
  select: [18, 28, 28],
  open: [60, 40, 90],
  close: [45, 30, 65],
  success: [25, 35, 45],
};

const canVibrate = () => (
  typeof navigator !== 'undefined'
  && typeof navigator.vibrate === 'function'
);

export function useVibration(defaultPattern: HapticPattern | number | number[] = 'tap') {
  const vibrate = useCallback((pattern: HapticPattern | number | number[] = defaultPattern) => {
    if (!canVibrate()) return false;

    const resolvedPattern = typeof pattern === 'string' ? HAPTIC_PATTERNS[pattern] : pattern;
    return navigator.vibrate(resolvedPattern);
  }, [defaultPattern]);

  return { canVibrate: canVibrate(), vibrate };
}
