/**
 * Filters known Three.js / R3F deprecation noise until upstream migrates.
 * - PCFSoftShadowMap: fixed via Canvas `shadows="percentage"` in SceneCanvas.
 * - THREE.Clock: @react-three/fiber v9 still uses Clock; v10 switches to Timer.
 *   @see https://github.com/pmndrs/react-three-fiber/issues/3741
 */
const SUPPRESSED_WARN_PREFIXES = [
  'THREE.Clock: This module has been deprecated',
] as const;

export const suppressKnownThreeWarnings = (): void => {
  if (import.meta.env.PROD) return;

  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === 'string' && SUPPRESSED_WARN_PREFIXES.some((p) => first.includes(p))) {
      return;
    }
    originalWarn.apply(console, args);
  };
};
