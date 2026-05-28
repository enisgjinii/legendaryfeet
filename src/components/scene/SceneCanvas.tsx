import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Center, ContactShadows, AdaptiveDpr, Html, useProgress } from '@react-three/drei';
import { Lights } from './Lights';
import { Controls } from './Controls';
import { AssetModel, type LidTuning, type SupplyTarget } from './AssetModel';

export type ViewerState = 'loading' | 'ready' | 'opening' | 'open' | 'closing' | 'closed' | 'error';

interface SceneCanvasProps {
  lidTuning?: LidTuning;
  rotationEnabled?: boolean;
  soundSrc?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onSupplyTargetClear?: () => void;
  onSupplyTarget?: (target: SupplyTarget) => void;
  onStateChange?: (state: ViewerState) => void;
}

function SceneLoader() {
  const { progress } = useProgress();

  return (
    <Html center>
      <div
        role="status"
        aria-live="polite"
        style={{
          minWidth: 180,
          padding: '12px 14px',
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 8,
          background: 'rgba(7, 10, 18, 0.82)',
          color: '#f7f8fb',
          font: '500 12px/1.4 Roboto, system-ui, sans-serif',
          textAlign: 'center',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          backdropFilter: 'blur(10px)',
        }}
      >
        Loading model {Math.round(progress)}%
      </div>
    </Html>
  );
}

export function SceneCanvas({
  lidTuning,
  rotationEnabled = true,
  soundSrc,
  onCanvasReady,
  onOpen,
  onClose,
  onSupplyTargetClear,
  onSupplyTarget,
  onStateChange,
}: SceneCanvasProps) {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 1.0, 3.5], fov: 45, near: 0.1, far: 100 }}
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      dpr={[1, 2]}
      onCreated={({ gl }) => onCanvasReady?.(gl.domElement)}
    >
      <AdaptiveDpr pixelated />
      <Suspense fallback={<SceneLoader />}>
        <Lights />
        <Controls />
        <Environment preset="city" />
        <Center>
          <AssetModel
            src="/model/ASSET.glb"
            lidTuning={lidTuning}
            rotationEnabled={rotationEnabled}
            soundSrc={soundSrc}
            onOpen={onOpen}
            onClose={onClose}
            onSupplyTargetClear={onSupplyTargetClear}
            onSupplyTarget={onSupplyTarget}
            onStateChange={onStateChange}
          />
        </Center>
        <ContactShadows
          position={[0, -0.55, 0]}
          opacity={0.5}
          scale={6}
          blur={2.5}
          far={3}
          color="#1a1a2e"
        />
      </Suspense>
    </Canvas>
  );
}
