import { useCallback } from 'react';

export function useVibration(pattern: number | number[] = 100) {
  const vibrate = useCallback(() => {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  }, [pattern]);

  return { vibrate };
}
