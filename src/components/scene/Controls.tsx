import { OrbitControls } from '@react-three/drei';
import { forwardRef } from 'react';

export type OrbitControlsHandle = {
  reset: () => void;
  target: { set: (x: number, y: number, z: number) => void };
};

interface ControlsProps {
  enabled?: boolean;
}

export const Controls = forwardRef<OrbitControlsHandle, ControlsProps>(function Controls(
  { enabled = true },
  ref,
) {
  return (
    <OrbitControls
      ref={ref as never}
      enabled={enabled}
      enablePan={false}
      minDistance={1.8}
      maxDistance={12}
      maxPolarAngle={Math.PI * 0.8}
      minPolarAngle={Math.PI * 0.15}
      dampingFactor={0.08}
      enableDamping
      rotateSpeed={0.7}
      zoomSpeed={0.8}
      touches={{ ONE: 0, TWO: 2 }}
    />
  );
});
