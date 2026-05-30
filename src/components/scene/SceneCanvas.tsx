import { Suspense, useEffect, useRef, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Center, ContactShadows, AdaptiveDpr, Html, useProgress } from '@react-three/drei';
import { Lights } from './Lights';
import { Controls } from './Controls';
import { AssetModel, type AssetModelHandle, type LidTuning, type SupplyTarget } from './AssetModel';
import type { ModelExportPose } from '../../utils/export';

export type ViewerState = 'loading' | 'ready' | 'opening' | 'open' | 'closing' | 'closed' | 'error';

export type SceneCanvasHandle = {
  exportModel: (pose: ModelExportPose) => Promise<void>;
};

interface SceneCanvasProps {
  lidTuning?: LidTuning;
  rotationEnabled?: boolean;
  soundSrc?: string;
  sceneApiRef?: RefObject<SceneCanvasHandle | null>;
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
          minWidth: 160,
          padding: '12px 18px',
          border: '1px solid rgba(255, 255, 255, 0.62)',
          borderRadius: 22,
          background: 'rgba(255, 255, 255, 0.72)',
          color: 'rgba(15, 23, 42, 0.88)',
          font: '600 13px/1.35 -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
          textAlign: 'center',
          letterSpacing: '-0.02em',
          boxShadow: '0 12px 40px rgba(15, 23, 42, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(40px) saturate(180%)',
        }}
      >
        Loading model {Math.round(progress)}%
      </div>
    </Html>
  );
}

function SceneContent({
  lidTuning,
  rotationEnabled,
  soundSrc,
  modelApiRef,
  onOpen,
  onClose,
  onSupplyTargetClear,
  onSupplyTarget,
  onStateChange,
}: Omit<SceneCanvasProps, 'onCanvasReady' | 'sceneApiRef'> & {
  modelApiRef: RefObject<AssetModelHandle | null>;
}) {
  return (
    <>
      <Lights />
      <Controls />
      <Environment preset="city" />
      <Center>
        <AssetModel
          src="/model/ASSET.glb"
          lidTuning={lidTuning}
          rotationEnabled={rotationEnabled}
          soundSrc={soundSrc}
          exportApiRef={modelApiRef}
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
    </>
  );
}

export function SceneCanvas({
  lidTuning,
  rotationEnabled = true,
  soundSrc,
  sceneApiRef,
  onCanvasReady,
  onOpen,
  onClose,
  onSupplyTargetClear,
  onSupplyTarget,
  onStateChange,
}: SceneCanvasProps) {
  const modelApiRef = useRef<AssetModelHandle | null>(null);

  useEffect(() => {
    if (!sceneApiRef) return undefined;

    sceneApiRef.current = {
      exportModel: (pose) => {
        if (!modelApiRef.current) {
          return Promise.reject(new Error('3D model is not ready yet.'));
        }
        return modelApiRef.current.exportGlb(pose);
      },
    };

    return () => {
      sceneApiRef.current = null;
    };
  }, [sceneApiRef]);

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
        <SceneContent
          lidTuning={lidTuning}
          rotationEnabled={rotationEnabled}
          soundSrc={soundSrc}
          modelApiRef={modelApiRef}
          onOpen={onOpen}
          onClose={onClose}
          onSupplyTargetClear={onSupplyTargetClear}
          onSupplyTarget={onSupplyTarget}
          onStateChange={onStateChange}
        />
      </Suspense>
    </Canvas>
  );
}
