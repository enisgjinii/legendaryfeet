import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { SceneCanvasHandle, ViewerState } from './components/scene/SceneCanvas';
import type { SupplyTarget } from './components/scene/AssetModel';
import { DEFAULT_LID_TUNING } from './components/scene/lidTuning';
import { LiquidLogo } from './components/ui/LiquidLogo';
import { LiquidOptions } from './components/ui/LiquidOptions';
import { LiquidShell } from './components/ui/LiquidShell';
import {
  BACKGROUND_PRESETS,
  type BackgroundPresetId,
  type EnvironmentPresetId,
} from './types/viewer';
import {
  CanvasRecorder,
  canRecordCanvas,
  downloadRecording,
  exportCanvasImage,
  pickRecordingProfile,
  type ImageExportFormat,
  type ModelExportPose,
  type VideoExportFormat,
} from './utils/export';

const SceneCanvas = lazy(() => import('./components/scene/SceneCanvas').then((module) => ({
  default: module.SceneCanvas,
})));

function App() {
  const [viewerState, setViewerState] = useState<ViewerState>('loading');
  const [lastSupplyTarget, setLastSupplyTarget] = useState<string | null>(null);
  const [background, setBackground] = useState<BackgroundPresetId>('paper');
  const [environment, setEnvironment] = useState<EnvironmentPresetId>('city');
  const [isRotationEnabled, setIsRotationEnabled] = useState(true);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isHapticsEnabled, setIsHapticsEnabled] = useState(true);
  const [isShadowsEnabled, setIsShadowsEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [preferredVideoFormat, setPreferredVideoFormat] = useState<VideoExportFormat>('webm');
  const [isExportingModel, setIsExportingModel] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneApiRef = useRef<SceneCanvasHandle | null>(null);
  const recorderRef = useRef(new CanvasRecorder());

  const selectedBackground = BACKGROUND_PRESETS[background];
  const canUseHaptics = typeof navigator !== 'undefined' && 'vibrate' in navigator;

  const handleClose = useCallback(() => {
    setLastSupplyTarget(null);
  }, []);

  const handleSupplyTarget = useCallback((target: SupplyTarget) => {
    setLastSupplyTarget(target.label);
  }, []);

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
    setCanRecord(canRecordCanvas(canvas));
    const profile = pickRecordingProfile();
    if (profile) setPreferredVideoFormat(profile.format);
  }, []);

  const handleExportImage = useCallback(async (format: ImageExportFormat) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    await exportCanvasImage(canvas, format, selectedBackground);
  }, [selectedBackground]);

  const handleExportModel = useCallback(async (pose: ModelExportPose) => {
    if (!sceneApiRef.current || isExportingModel) return;

    setIsExportingModel(true);
    try {
      await sceneApiRef.current.exportModel(pose);
    } finally {
      setIsExportingModel(false);
    }
  }, [isExportingModel]);

  const handleToggleRecording = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (recorderRef.current.isRecording) {
      try {
        const { blob, format } = await recorderRef.current.stop();
        downloadRecording(blob, format);
      } finally {
        setIsRecording(false);
      }
      return;
    }

    try {
      recorderRef.current.start(canvas);
      setIsRecording(true);
    } catch {
      setCanRecord(false);
    }
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen unavailable in this browser/context.
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => () => {
    if (recorderRef.current.isRecording) {
      void recorderRef.current.stop().catch(() => undefined);
    }
  }, []);

  return (
    <div className="liquid-app">
      <div
        className="liquid-backdrop"
        style={{
          backgroundColor: selectedBackground.base,
          backgroundImage: selectedBackground.glow,
        }}
        aria-hidden
      />

      <div className="liquid-canvas">
        <Suspense fallback={null}>
          <SceneCanvas
            lidTuning={DEFAULT_LID_TUNING}
            rotationEnabled={isRotationEnabled}
            soundEnabled={isSoundEnabled}
            hapticsEnabled={isHapticsEnabled}
            shadowsEnabled={isShadowsEnabled}
            environmentPreset={environment}
            sceneApiRef={sceneApiRef}
            onClose={handleClose}
            onSupplyTargetClear={() => setLastSupplyTarget(null)}
            onSupplyTarget={handleSupplyTarget}
            onStateChange={setViewerState}
            onCanvasReady={handleCanvasReady}
          />
        </Suspense>
      </div>

      <LiquidLogo />

      <LiquidOptions
        background={background}
        environment={environment}
        viewerState={viewerState}
        canExportModel={viewerState !== 'loading'}
        canRecord={canRecord}
        canUseHaptics={canUseHaptics}
        isExportingModel={isExportingModel}
        isFullscreen={isFullscreen}
        isRecording={isRecording}
        isRotationEnabled={isRotationEnabled}
        isShadowsEnabled={isShadowsEnabled}
        isSoundEnabled={isSoundEnabled}
        isHapticsEnabled={isHapticsEnabled}
        preferredVideoFormat={preferredVideoFormat}
        onBackgroundChange={setBackground}
        onCloseBox={() => sceneApiRef.current?.closeBox()}
        onEnvironmentChange={setEnvironment}
        onExportImage={handleExportImage}
        onExportModel={handleExportModel}
        onOpenBox={() => sceneApiRef.current?.openBox()}
        onResetView={() => sceneApiRef.current?.resetView()}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleHaptics={() => setIsHapticsEnabled((current) => !current)}
        onToggleRecording={handleToggleRecording}
        onToggleRotation={() => setIsRotationEnabled((current) => !current)}
        onToggleShadows={() => setIsShadowsEnabled((current) => !current)}
        onToggleSound={() => setIsSoundEnabled((current) => !current)}
      />

      <LiquidShell
        isExportingModel={isExportingModel}
        isRecording={isRecording}
        lastSupplyTarget={lastSupplyTarget}
        viewerState={viewerState}
      />
    </div>
  );
}

export default App;
