import gsap from 'gsap';
import type { Object3D } from 'three';

export interface TimelineCallbacks {
  onStart?: () => void;
  onComplete?: () => void;
}

export function buildOpenTimeline(
  target: Object3D,
  callbacks?: TimelineCallbacks,
): gsap.core.Timeline {
  const tl = gsap.timeline({
    onStart: callbacks?.onStart,
    onComplete: callbacks?.onComplete,
    paused: true,
  });

  tl.to(target.rotation, {
    y: Math.PI * 2,
    duration: 0.8,
    ease: 'back.out(1.7)',
  })
    .to(
      target.scale,
      {
        x: 1.4,
        y: 1.4,
        z: 1.4,
        duration: 0.4,
        ease: 'power2.out',
      },
      '<0.2',
    )
    .to(
      target.position,
      {
        y: 0.5,
        duration: 0.4,
        ease: 'power2.out',
      },
      '<',
    );

  return tl;
}

export function buildCloseTimeline(
  target: Object3D,
  callbacks?: TimelineCallbacks,
): gsap.core.Timeline {
  const tl = gsap.timeline({
    onStart: callbacks?.onStart,
    onComplete: callbacks?.onComplete,
    paused: true,
  });

  tl.to(target.scale, {
    x: 1,
    y: 1,
    z: 1,
    duration: 0.35,
    ease: 'power2.inOut',
  }).to(
    target.position,
    {
      y: 0,
      duration: 0.35,
      ease: 'power2.inOut',
    },
    '<',
  );

  return tl;
}
