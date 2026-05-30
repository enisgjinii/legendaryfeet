import { lazy, Suspense, useState, useCallback, useMemo, useRef } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import type { ViewerState } from './components/scene/SceneCanvas';
import type { LidTuning, SupplyTarget } from './components/scene/AssetModel';
import { DEFAULT_LID_TUNING } from './components/scene/lidTuning';
import { HintChip } from './components/ui/HintChip';
import { LidTuningPanel } from './components/ui/LidTuningPanel';
import { StatusBadge } from './components/ui/StatusBadge';
import { ViewerToolbar } from './components/ui/ViewerToolbar';

const SceneCanvas = lazy(() => import('./components/scene/SceneCanvas').then((module) => ({
  default: module.SceneCanvas,
})));

export type BackgroundPresetId = 'studio' | 'classroom' | 'gallery' | 'paper';
export type ViewerThemeMode = 'light' | 'dark';

const BACKGROUND_PRESETS: Record<BackgroundPresetId, { base: string; glow: string }> = {
  studio: {
    base: '#080c14',
    glow: 'radial-gradient(ellipse at 50% 60%, rgba(25, 118, 210, 0.18) 0%, transparent 70%)',
  },
  classroom: {
    base: '#18231d',
    glow: 'radial-gradient(ellipse at 48% 55%, rgba(132, 204, 22, 0.17) 0%, transparent 68%)',
  },
  gallery: {
    base: '#14111a',
    glow: 'radial-gradient(ellipse at 50% 58%, rgba(236, 72, 153, 0.14) 0%, transparent 70%)',
  },
  paper: {
    base: '#e8e2d6',
    glow: 'radial-gradient(ellipse at 50% 56%, rgba(59, 130, 246, 0.18) 0%, transparent 72%)',
  },
};

const pickRecordingMimeType = () => {
  const candidates = [
    'video/mp4;codecs=h264',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];

  return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) ?? '';
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [viewerState, setViewerState] = useState<ViewerState>('loading');
  const [lastSupplyTarget, setLastSupplyTarget] = useState<string | null>(null);
  const [background, setBackground] = useState<BackgroundPresetId>('paper');
  const [themeMode, setThemeMode] = useState<ViewerThemeMode>('light');
  const [canRecord, setCanRecord] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isRotationEnabled, setIsRotationEnabled] = useState(true);
  const [isTuningOpen, setIsTuningOpen] = useState(false);
  const [lidTuning, setLidTuning] = useState<LidTuning>(DEFAULT_LID_TUNING);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const handleOpen = useCallback(() => setIsOpen(true), []);
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setLastSupplyTarget(null);
  }, []);
  const handleViewerStateChange = useCallback((state: ViewerState) => {
    setViewerState(state);
    if (state === 'closed' || state === 'ready') {
      setIsOpen(false);
    }
    if (state === 'open') {
      setIsOpen(true);
    }
  }, []);
  const isBusy = viewerState === 'loading' || viewerState === 'opening' || viewerState === 'closing';
  const selectedBackground = BACKGROUND_PRESETS[background];
  const isLightTheme = themeMode === 'light';
  const overlayTextColor = isLightTheme ? '#172033' : '#ffffff';
  const subtleTextColor = isLightTheme ? 'rgba(23,32,51,0.54)' : 'rgba(255,255,255,0.3)';
  const appTheme = useMemo(
    () => createTheme({
      palette: {
        mode: themeMode,
        primary: { main: isLightTheme ? '#2563eb' : '#7dd3fc' },
        secondary: { main: '#ec4899' },
      },
      typography: {
        fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      },
    }),
    [isLightTheme, themeMode],
  );

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
    setCanRecord(
      typeof MediaRecorder !== 'undefined'
      && typeof canvas.captureStream === 'function'
      && Boolean(pickRecordingMimeType()),
    );
  }, []);

  const handleSupplyTarget = useCallback((target: SupplyTarget) => {
    setLastSupplyTarget(target.label);
  }, []);

  const interactionText = isBusy
    ? 'Preparing Interactive Model'
    : lastSupplyTarget
      ? `Target ready: ${lastSupplyTarget}`
      : 'Drag to Orbit • Scroll to Zoom • Tap Box to Open & Reveal Content';

  const handleScreenshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `painter-pals-${Date.now()}.png`);
    }, 'image/png', 1);
  }, []);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    recorder.stop();
  }, []);

  const startRecording = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') return;

    const mimeType = pickRecordingMimeType();
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recordedChunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const outputType = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(recordedChunksRef.current, { type: outputType });
      const extension = outputType.includes('mp4') ? 'mp4' : 'webm';
      downloadBlob(blob, `painter-pals-recording-${Date.now()}.${extension}`);
      stream.getTracks().forEach((track) => track.stop());
      mediaRecorderRef.current = null;
      recordedChunksRef.current = [];
      setIsRecording(false);
    };

    mediaRecorderRef.current = recorder;
    recorder.start(1000);
    setIsRecording(true);
  }, []);

  const handleToggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
      return;
    }

    startRecording();
  }, [isRecording, startRecording, stopRecording]);

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Box
        sx={{
          width: '100vw',
          height: '100vh',
          position: 'relative',
          bgcolor: selectedBackground.base,
          overflow: 'hidden',
        }}
      >
        {/* Background radial glow */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: selectedBackground.glow,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {/* Three.js Canvas */}
        <Box sx={{ position: 'absolute', inset: 0, zIndex: 1 }}>
          <Suspense fallback={null}>
            <SceneCanvas
              lidTuning={lidTuning}
              rotationEnabled={isRotationEnabled}
            onOpen={handleOpen}
            onClose={handleClose}
            onSupplyTargetClear={() => setLastSupplyTarget(null)}
            onSupplyTarget={handleSupplyTarget}
            onStateChange={handleViewerStateChange}
            onCanvasReady={handleCanvasReady}
            />
          </Suspense>
        </Box>

        <ViewerToolbar
          background={background}
          canRecord={canRecord}
          isRecording={isRecording}
          isRotationEnabled={isRotationEnabled}
          isTuningOpen={isTuningOpen}
          themeMode={themeMode}
          onBackgroundChange={setBackground}
          onScreenshot={handleScreenshot}
          onThemeToggle={() => setThemeMode((current) => (current === 'dark' ? 'light' : 'dark'))}
          onToggleRotation={() => setIsRotationEnabled((current) => !current)}
          onToggleTuning={() => setIsTuningOpen((current) => !current)}
          onToggleRecording={handleToggleRecording}
        />

        <LidTuningPanel
          open={isTuningOpen}
          tuning={lidTuning}
          onChange={setLidTuning}
          onReset={() => setLidTuning(DEFAULT_LID_TUNING)}
          onToggle={() => setIsTuningOpen((current) => !current)}
        />

        {viewerState === 'loading' && (
          <Box
            sx={{
              position: 'absolute',
              left: 24,
              right: 24,
              top: { xs: 86, sm: 92 },
              zIndex: 11,
              maxWidth: 360,
              mx: 'auto',
            }}
          >
            <LinearProgress
              aria-label="Loading 3D model"
              sx={{
                height: 4,
                borderRadius: 999,
                bgcolor: 'rgba(255,255,255,0.08)',
                '& .MuiLinearProgress-bar': { bgcolor: '#7dd3fc' },
              }}
            />
          </Box>
        )}

        {/* Header */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            px: { xs: 2, sm: 4 },
            pt: { xs: 2, sm: 3 },
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography
            variant="h6"
            fontWeight={700}
            letterSpacing={2}
            sx={{ color: overlayTextColor, textTransform: 'uppercase', textShadow: isLightTheme ? '0 1px 18px rgba(255,255,255,0.7)' : 'none' }}
          >
            3D Viewer
          </Typography>
          <StatusBadge isOpen={isOpen} />
        </Box>

        {/* Bottom hint chip */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 40,
            left: 0,
            right: 0,
            zIndex: 10,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <HintChip isOpen={isOpen} />
        </Box>

        {/* Interaction Guide */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 15,
            left: 0,
            right: 0,
            px: 2,
            zIndex: 10,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Typography
            key={interactionText}
            variant="caption"
            sx={{
              color: lastSupplyTarget && !isBusy ? '#2563eb' : subtleTextColor,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              fontSize: { xs: '0.6rem', sm: '0.68rem' },
              fontWeight: 500,
              textAlign: 'center',
              maxWidth: 520,
              animation: 'targetReadyFade 320ms ease-out',
              '@keyframes targetReadyFade': {
                from: { opacity: 0, transform: 'translateY(4px)' },
                to: { opacity: 1, transform: 'translateY(0)' },
              },
            }}
          >
            {interactionText}
          </Typography>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
