import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Center } from '@react-three/drei';
import { Lights } from './Lights';
import { Controls } from './Controls';
import { PlaceholderModel } from './PlaceholderModel';

interface SceneCanvasProps {
  soundSrc?: string;
  onOpen?: () => void;
  onClose?: () => void;
}

export function SceneCanvas({ soundSrc, onOpen, onClose }: SceneCanvasProps) {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 1.5, 5], fov: 50, near: 0.1, far: 100 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: true }}
    >
      <Suspense fallback={null}>
        <Lights />
        <Controls />
        <Environment preset="city" />
        <Center>
          {/* Replace <PlaceholderModel> with <AssetModel src="/ASSET.glb" /> when ready */}
          <PlaceholderModel soundSrc={soundSrc} onOpen={onOpen} onClose={onClose} />
        </Center>
      </Suspense>
    </Canvas>
  );
}
