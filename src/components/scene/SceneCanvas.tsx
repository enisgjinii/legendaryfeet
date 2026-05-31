import { Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Center, ContactShadows, AdaptiveDpr, Html, useProgress } from '@react-three/drei';
import { Lights } from './Lights';
import { Controls, type OrbitControlsHandle } from './Controls';
import { AssetModel, type AssetModelHandle, type LidTuning, type SupplyTarget } from './AssetModel';
import type { EnvironmentPresetId } from '../../types/viewer';
import type { ModelExportPose } from '../../utils/export';

export type ViewerState = 'loading' | 'ready' | 'opening' | 'open' | 'closing' | 'closed' | 'error';

export type SceneCanvasHandle = {
  exportModel: (pose: ModelExportPose) => Promise<void>;
  openBox: () => void;
  closeBox: () => void;
  toggleBox: () => void;
  resetView: () => void;
};

interface SceneCanvasProps {
  lidTuning?: LidTuning;
  rotationEnabled?: boolean;
  soundEnabled?: boolean;
  hapticsEnabled?: boolean;
  shadowsEnabled?: boolean;
  environmentPreset?: EnvironmentPresetId;
  soundSrc?: string;
  sceneApiRef?: RefObject<SceneCanvasHandle | null>;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onSupplyTargetClear?: () => void;
  onSupplyTarget?: (target: SupplyTarget) => void;
  onStateChange?: (state: ViewerState) => void;
}

const DEFAULT_CAMERA = {
  position: [0, 1, 3.5] as [number, number, number],
  fov: 45,
};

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

function CameraResetBridge({
  controlsRef,
  resetToken,
}: {
  controlsRef: RefObject<OrbitControlsHandle | null>;
  resetToken: number;
}) {
  const { camera } = useThree();

  useEffect(() => {
    if (resetToken === 0) return;
    camera.position.set(...DEFAULT_CAMERA.position);
    controlsRef.current?.target.set(0, 0, 0);
    controlsRef.current?.reset();
  }, [camera, controlsRef, resetToken]);

  return null;
}

function SceneContent({
  lidTuning,
  rotationEnabled,
  soundEnabled,
  hapticsEnabled,
  shadowsEnabled,
  environmentPreset,
  soundSrc,
  modelApiRef,
  controlsRef,
  resetToken,
  onOpen,
  onClose,
  onSupplyTargetClear,
  onSupplyTarget,
  onStateChange,
}: Omit<SceneCanvasProps, 'onCanvasReady' | 'sceneApiRef'> & {
  modelApiRef: RefObject<AssetModelHandle | null>;
  controlsRef: RefObject<OrbitControlsHandle | null>;
  resetToken: number;
}) {
  return (
    <>
      <CameraResetBridge controlsRef={controlsRef} resetToken={resetToken} />
      <Lights />
      <Controls ref={controlsRef} />
      <Environment preset={environmentPreset ?? 'studio'} background={false} environmentIntensity={0.95} />
      <Center>
        <AssetModel
          src="/model/ASSET.glb"
          lidTuning={lidTuning}
          rotationEnabled={rotationEnabled}
          soundEnabled={soundEnabled}
          hapticsEnabled={hapticsEnabled}
          soundSrc={soundSrc}
          exportApiRef={modelApiRef}
          onOpen={onOpen}
          onClose={onClose}
          onSupplyTargetClear={onSupplyTargetClear}
          onSupplyTarget={onSupplyTarget}
          onStateChange={onStateChange}
        />
        {shadowsEnabled !== false && (
          <ContactShadows
            position={[0, -0.46, 0]}
            opacity={0.46}
            scale={4.2}
            blur={1.85}
            far={2.1}
            color="#141824"
          />
        )}
      </Center>
    </>
  );
}

export function SceneCanvas({
  lidTuning,
  rotationEnabled = true,
  soundEnabled = true,
  hapticsEnabled = true,
  shadowsEnabled = true,
  environmentPreset = 'city',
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
  const controlsRef = useRef<OrbitControlsHandle | null>(null);
  const [resetToken, setResetToken] = useState(0);

  const resetView = useCallback(() => {
    setResetToken((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!sceneApiRef) return undefined;

    sceneApiRef.current = {
      exportModel: (pose) => {
        if (!modelApiRef.current) {
          return Promise.reject(new Error('3D model is not ready yet.'));
        }
        return modelApiRef.current.exportGlb(pose);
      },
      openBox: () => modelApiRef.current?.openBox(),
      closeBox: () => modelApiRef.current?.closeBox(),
      toggleBox: () => modelApiRef.current?.toggleBox(),
      resetView,
    };

    return () => {
      sceneApiRef.current = null;
    };
  }, [resetView, sceneApiRef]);

  return (
    <Canvas
      shadows={shadowsEnabled ? 'percentage' : false}
      camera={{ position: DEFAULT_CAMERA.position, fov: DEFAULT_CAMERA.fov, near: 0.1, far: 100 }}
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
          soundEnabled={soundEnabled}
          hapticsEnabled={hapticsEnabled}
          shadowsEnabled={shadowsEnabled}
          environmentPreset={environmentPreset}
          soundSrc={soundSrc}
          modelApiRef={modelApiRef}
          controlsRef={controlsRef}
          resetToken={resetToken}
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
