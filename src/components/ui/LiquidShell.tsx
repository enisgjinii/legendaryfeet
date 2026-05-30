import type { ViewerState } from '../scene/SceneCanvas';

interface LiquidShellProps {
  isExportingModel: boolean;
  isRecording: boolean;
  lastSupplyTarget: string | null;
  viewerState: ViewerState;
}

export function LiquidShell({
  isExportingModel,
  isRecording,
  lastSupplyTarget,
  viewerState,
}: LiquidShellProps) {
  const isBusy = viewerState === 'loading' || viewerState === 'opening' || viewerState === 'closing';

  let message = 'Tap to open';
  if (isExportingModel) message = 'Exporting 3D model…';
  else if (isRecording) message = 'Recording… tap ··· to stop';
  else if (viewerState === 'loading') message = 'Loading…';
  else if (viewerState === 'opening') message = 'Opening…';
  else if (viewerState === 'closing') message = 'Closing…';
  else if (lastSupplyTarget) message = lastSupplyTarget;
  else if (viewerState === 'open') message = 'Tap to close';

  return (
    <div className="liquid-caption-wrap">
      <p
        className={[
          'liquid-caption',
          'liquid-glass',
          isExportingModel ? 'is-busy' : '',
          isRecording ? 'is-recording' : '',
          lastSupplyTarget && !isRecording && !isExportingModel ? 'is-accent' : '',
          isBusy ? 'is-busy' : '',
        ].filter(Boolean).join(' ')}
        aria-live="polite"
      >
        {message}
      </p>
    </div>
  );
}
