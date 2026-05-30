import { useCallback, useEffect, useRef } from 'react';

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

interface UseSoundOptions {
  /** Output volume in the 0–1 range. */
  volume?: number;
}

/**
 * Plays an interaction sound for the art-kit box.
 *
 * - When `src` is provided, an HTMLAudioElement is used (custom asset).
 * - When `src` is omitted, a crisp "click-clack" latch sound is synthesized
 *   with the Web Audio API. This keeps the deliverable asset-free and works
 *   offline / on Replit without bundling a binary file.
 *
 * The AudioContext is created lazily on first playback so it is unlocked by the
 * user gesture (tap/click) that triggers the open/close animation, satisfying
 * browser autoplay policies.
 */
export function useSound(src?: string, { volume = 0.5 }: UseSoundOptions = {}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const contextRef = useRef<AudioContext | null>(null);

  const getContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;

    const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) return null;

    if (!contextRef.current) {
      contextRef.current = new Ctor();
    }

    if (contextRef.current.state === 'suspended') {
      void contextRef.current.resume();
    }

    return contextRef.current;
  }, []);

  const playSynthClick = useCallback(() => {
    const context = getContext();
    if (!context) return;

    const now = context.currentTime;
    // Two short, descending clicks emulate a latch releasing ("click-clack").
    const clicks = [
      { delay: 0, peak: volume, freq: 520 },
      { delay: 0.085, peak: volume * 0.7, freq: 400 },
    ];

    clicks.forEach(({ delay, peak, freq }) => {
      const start = now + delay;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();

      filter.type = 'bandpass';
      filter.frequency.value = freq * 4;
      filter.Q.value = 1.4;

      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(freq, start);
      oscillator.frequency.exponentialRampToValueAtTime(170, start + 0.05);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0001), start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);

      oscillator.start(start);
      oscillator.stop(start + 0.09);
    });
  }, [getContext, volume]);

  const play = useCallback(() => {
    if (src) {
      if (!audioRef.current) {
        audioRef.current = new Audio(src);
        audioRef.current.volume = volume;
      }
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // Autoplay blocked — a user gesture is required.
      });
      return;
    }

    playSynthClick();
  }, [playSynthClick, src, volume]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  useEffect(() => {
    return () => {
      const context = contextRef.current;
      if (context && context.state !== 'closed') {
        void context.close();
      }
    };
  }, []);

  return { play, stop };
}
