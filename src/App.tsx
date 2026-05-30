import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Object3D } from 'three';
import type { SceneCanvasHandle, ViewerState } from './components/scene/SceneCanvas';
import type { SupplyTarget } from './components/scene/AssetModel';
import { DEFAULT_LID_TUNING } from './components/scene/lidTuning';
import { LiquidLogo } from './components/ui/LiquidLogo';
import { LiquidOptions } from './components/ui/LiquidOptions';
import { LiquidShell } from './components/ui/LiquidShell';
import { TransformInspector } from './components/ui/TransformInspector';
import { BACKGROUND_PRESETS, type BackgroundPresetId } from './types/viewer';
import type { TransformMode, TransformValues } from './types/transformEditor';
import { readTransformValues } from './types/transformEditor';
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
  const [isRotationEnabled, setIsRotationEnabled] = useState(true);
  const [canRecord, setCanRecord] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [preferredVideoFormat, setPreferredVideoFormat] = useState<VideoExportFormat>('webm');
  const [isExportingModel, setIsExportingModel] = useState(false);
  const [transformEditorEnabled, setTransformEditorEnabled] = useState(false);
  const [transformMode, setTransformMode] = useState<TransformMode>('translate');
  const [transformOverrides, setTransformOverrides] = useState<Record<string, TransformValues>>({});
  const [selectedTransformId, setSelectedTransformId] = useState<string | null>(null);
  const [selectedTransformLabel, setSelectedTransformLabel] = useState<string | null>(null);
  const [selectedTransformObject, setSelectedTransformObject] = useState<Object3D | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneApiRef = useRef<SceneCanvasHandle | null>(null);
  const recorderRef = useRef(new CanvasRecorder());

  const selectedBackground = BACKGROUND_PRESETS[background];
  const canUseTransformEditor = viewerState === 'closed' || viewerState === 'ready';
  const isTransformEditorActive = transformEditorEnabled && canUseTransformEditor;
  const selectedTransformValues = useMemo(
    () => (selectedTransformId ? transformOverrides[selectedTransformId] ?? null : null),
    [selectedTransformId, transformOverrides],
  );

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
    await exportCanvasImage(canvas, format);
  }, []);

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
      } catch {
        // Ignore stop errors when recording was already cleared.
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

  const handleTransformSelect = useCallback((id: string, label: string, object: Object3D) => {
    setSelectedTransformId(id);
    setSelectedTransformLabel(label);
    setSelectedTransformObject(object);
    setTransformOverrides((current) => {
      if (current[id]) return current;
      return { ...current, [id]: readTransformValues(object) };
    });
  }, []);

  const handleTransformChange = useCallback((id: string, values: TransformValues) => {
    setTransformOverrides((current) => ({ ...current, [id]: values }));
  }, []);

  const handleCloseTransformEditor = useCallback(() => {
    setTransformEditorEnabled(false);
    setSelectedTransformId(null);
    setSelectedTransformLabel(null);
    setSelectedTransformObject(null);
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
            sceneApiRef={sceneApiRef}
            transformEditMode={isTransformEditorActive}
            transformMode={transformMode}
            transformOverrides={transformOverrides}
            selectedTransformId={selectedTransformId}
            selectedTransformObject={selectedTransformObject}
            onClose={handleClose}
            onSupplyTargetClear={() => setLastSupplyTarget(null)}
            onSupplyTarget={handleSupplyTarget}
            onStateChange={setViewerState}
            onCanvasReady={handleCanvasReady}
            onTransformSelect={handleTransformSelect}
            onTransformChange={handleTransformChange}
          />
        </Suspense>
      </div>

      <LiquidLogo />

      <LiquidOptions
        background={background}
        canExportModel={viewerState !== 'loading'}
        canRecord={canRecord}
        canUseTransformEditor={canUseTransformEditor}
        isExportingModel={isExportingModel}
        isRecording={isRecording}
        isRotationEnabled={isRotationEnabled}
        isTransformEditorEnabled={transformEditorEnabled}
        preferredVideoFormat={preferredVideoFormat}
        onBackgroundChange={setBackground}
        onExportImage={handleExportImage}
        onExportModel={handleExportModel}
        onToggleRecording={handleToggleRecording}
        onToggleRotation={() => setIsRotationEnabled((current) => !current)}
        onToggleTransformEditor={() => {
          setTransformEditorEnabled((current) => {
            if (current) {
              setSelectedTransformId(null);
              setSelectedTransformLabel(null);
              setSelectedTransformObject(null);
            }
            return !current;
          });
        }}
      />

      <TransformInspector
        enabled={isTransformEditorActive}
        selectedId={selectedTransformId}
        selectedLabel={selectedTransformLabel}
        selectedObject={selectedTransformObject}
        mode={transformMode}
        values={selectedTransformValues}
        onModeChange={setTransformMode}
        onValuesChange={handleTransformChange}
        onClearSelection={() => {
          setSelectedTransformId(null);
          setSelectedTransformLabel(null);
          setSelectedTransformObject(null);
        }}
        onClose={handleCloseTransformEditor}
      />

      <LiquidShell
        isExportingModel={isExportingModel}
        isRecording={isRecording}
        isTransformEditorEnabled={isTransformEditorActive}
        lastSupplyTarget={lastSupplyTarget}
        viewerState={viewerState}
      />
    </div>
  );
}

export default App;
