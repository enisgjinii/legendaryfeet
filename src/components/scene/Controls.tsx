import { OrbitControls } from '@react-three/drei';

interface ControlsProps {
  enabled?: boolean;
}

export function Controls({ enabled = true }: ControlsProps) {
  return (
    <OrbitControls
      enabled={enabled}
      enablePan={false}
      minDistance={2}
      maxDistance={10}
      maxPolarAngle={Math.PI * 0.85}
      minPolarAngle={Math.PI * 0.1}
      dampingFactor={0.05}
      enableDamping
    />
  );
}
