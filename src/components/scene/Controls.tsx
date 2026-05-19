import { OrbitControls } from '@react-three/drei';

interface ControlsProps {
  enabled?: boolean;
}

export function Controls({ enabled = true }: ControlsProps) {
  return (
    <OrbitControls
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
      /* Touch-friendly: smoother on mobile */
      touches={{ ONE: 0, TWO: 2 }}
    />
  );
}
