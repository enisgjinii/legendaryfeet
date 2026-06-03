import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ViewerState } from '../scene/SceneCanvas';
import {
  BACKGROUND_LABELS,
  BACKGROUND_PRESETS,
  ENVIRONMENT_LABELS,
  ENVIRONMENT_PRESETS,
  type BackgroundPresetId,
  type EnvironmentPresetId,
} from '../../types/viewer';
import type { ImageExportFormat, ModelExportPose, VideoExportFormat } from '../../utils/export';
import { useVibration, type HapticPattern } from '../../hooks/useVibration';

interface LiquidOptionsProps {
  background: BackgroundPresetId;
  environment: EnvironmentPresetId;
  viewerState: ViewerState;
  canExportModel: boolean;
  canRecord: boolean;
  canUseHaptics: boolean;
  isExportingModel: boolean;
  isFullscreen: boolean;
  isRecording: boolean;
  isRotationEnabled: boolean;
  isShadowsEnabled: boolean;
  isSoundEnabled: boolean;
  isHapticsEnabled: boolean;
  preferredVideoFormat: VideoExportFormat;
  onBackgroundChange: (id: BackgroundPresetId) => void;
  onCloseBox: () => void;
  onEnvironmentChange: (id: EnvironmentPresetId) => void;
  onExportImage: (format: ImageExportFormat) => void;
  onExportModel: (pose: ModelExportPose) => void;
  onOpenBox: () => void;
  onResetView: () => void;
  onToggleFullscreen: () => void;
  onToggleHaptics: () => void;
  onToggleRecording: () => void;
  onToggleRotation: () => void;
  onToggleShadows: () => void;
  onToggleSound: () => void;
}

const IMAGE_EXPORTS: Array<{ format: ImageExportFormat; label: string }> = [
  { format: 'png', label: 'PNG' },
  { format: 'jpeg', label: 'JPG' },
  { format: 'webp', label: 'WebP' },
];

const ToggleRow = ({
  label,
  pressed,
  onClick,
  disabled = false,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <div className="liquid-options-row">
    <span className="liquid-options-label">{label}</span>
    <button
      type="button"
      role="menuitem"
      className={`liquid-options-toggle${pressed ? ' is-on' : ''}`}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="liquid-options-toggle-knob" />
    </button>
  </div>
);

export function LiquidOptions({
  background,
  environment,
  viewerState,
  canExportModel,
  canRecord,
  canUseHaptics,
  isExportingModel,
  isFullscreen,
  isRecording,
  isRotationEnabled,
  isShadowsEnabled,
  isSoundEnabled,
  isHapticsEnabled,
  preferredVideoFormat,
  onBackgroundChange,
  onCloseBox,
  onEnvironmentChange,
  onExportImage,
  onExportModel,
  onOpenBox,
  onResetView,
  onToggleFullscreen,
  onToggleHaptics,
  onToggleRecording,
  onToggleRotation,
  onToggleShadows,
  onToggleSound,
}: LiquidOptionsProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const videoLabel = preferredVideoFormat.toUpperCase();
  const isBusy = viewerState === 'loading' || viewerState === 'opening' || viewerState === 'closing';
  const canOpenBox = !isBusy && (viewerState === 'closed' || viewerState === 'ready');
  const canCloseBox = viewerState === 'open';
  const { vibrate } = useVibration();
  const triggerHaptic = useCallback((pattern: HapticPattern = 'tap') => {
    if (canUseHaptics && isHapticsEnabled) vibrate(pattern);
  }, [canUseHaptics, isHapticsEnabled, vibrate]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="liquid-options" ref={rootRef}>
      <button
        type="button"
        className={`liquid-options-trigger liquid-glass${isRecording ? ' is-recording' : ''}`}
        aria-label={open ? 'Close options' : 'Open options'}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          triggerHaptic('tap');
          setOpen((current) => !current);
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="8" cy="3.5" r="1.35" fill="currentColor" />
          <circle cx="8" cy="8" r="1.35" fill="currentColor" />
          <circle cx="8" cy="12.5" r="1.35" fill="currentColor" />
        </svg>
      </button>

      {open && (
        <div id={menuId} className="liquid-options-menu liquid-options-menu-scroll liquid-glass" role="menu">
          <p className="liquid-options-heading">Background</p>
          <div className="liquid-options-segment liquid-options-segment-3" role="group" aria-label="Background">
            {(Object.keys(BACKGROUND_PRESETS) as BackgroundPresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={background === id}
                className={`liquid-options-chip${background === id ? ' is-active' : ''}`}
                onClick={() => {
                  triggerHaptic('tap');
                  onBackgroundChange(id);
                }}
              >
                {BACKGROUND_LABELS[id]}
              </button>
            ))}
          </div>

          <p className="liquid-options-heading">Scene lighting</p>
          <div className="liquid-options-segment" role="group" aria-label="Scene lighting">
            {ENVIRONMENT_PRESETS.map((id) => (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={environment === id}
                className={`liquid-options-chip${environment === id ? ' is-active' : ''}`}
                onClick={() => {
                  triggerHaptic('tap');
                  onEnvironmentChange(id);
                }}
              >
                {ENVIRONMENT_LABELS[id]}
              </button>
            ))}
          </div>

          <div className="liquid-options-divider" />

          <p className="liquid-options-heading">Experience</p>
          <ToggleRow
            label="Sound effects"
            pressed={isSoundEnabled}
            onClick={() => {
              triggerHaptic('toggle');
              onToggleSound();
            }}
          />
          <ToggleRow
            label="Haptic feedback"
            pressed={isHapticsEnabled}
            onClick={() => {
              if (canUseHaptics) vibrate('toggle');
              onToggleHaptics();
            }}
            disabled={!canUseHaptics}
          />
          <ToggleRow
            label="Idle spin"
            pressed={isRotationEnabled}
            onClick={() => {
              triggerHaptic('toggle');
              onToggleRotation();
            }}
          />
          <ToggleRow
            label="Ground shadow"
            pressed={isShadowsEnabled}
            onClick={() => {
              triggerHaptic('toggle');
              onToggleShadows();
            }}
          />

          <div className="liquid-options-divider" />

          <p className="liquid-options-heading">Box controls</p>
          <div className="liquid-options-segment" role="group" aria-label="Box controls">
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              disabled={!canOpenBox}
              onClick={() => {
                triggerHaptic('open');
                onOpenBox();
                setOpen(false);
              }}
            >
              Open box
            </button>
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              disabled={!canCloseBox}
              onClick={() => {
                triggerHaptic('close');
                onCloseBox();
                setOpen(false);
              }}
            >
              Close box
            </button>
          </div>

          <p className="liquid-options-heading">View</p>
          <div className="liquid-options-segment" role="group" aria-label="View">
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              disabled={viewerState === 'loading'}
              onClick={() => {
                triggerHaptic('tap');
                onResetView();
                setOpen(false);
              }}
            >
              Reset view
            </button>
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              onClick={() => {
                triggerHaptic('toggle');
                onToggleFullscreen();
                setOpen(false);
              }}
            >
              {isFullscreen ? 'Exit full screen' : 'Full screen'}
            </button>
          </div>

          <div className="liquid-options-divider" />

          <p className="liquid-options-heading">Export 3D model</p>
          <div className="liquid-options-segment" role="group" aria-label="Export 3D model">
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              disabled={!canExportModel || isExportingModel}
              onClick={() => {
                triggerHaptic('success');
                void onExportModel('closed');
                setOpen(false);
              }}
            >
              Closed GLB
            </button>
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              disabled={!canExportModel || isExportingModel}
              onClick={() => {
                triggerHaptic('success');
                void onExportModel('open');
                setOpen(false);
              }}
            >
              Open GLB
            </button>
          </div>

          <p className="liquid-options-heading">Export image</p>
          <div className="liquid-options-segment liquid-options-segment-3" role="group" aria-label="Export image">
            {IMAGE_EXPORTS.map(({ format, label }) => (
              <button
                key={format}
                type="button"
                role="menuitem"
                className="liquid-options-chip"
                onClick={() => {
                  triggerHaptic('success');
                  onExportImage(format);
                  setOpen(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="liquid-options-heading">Export video</p>
          <button
            type="button"
            role="menuitem"
            className={`liquid-options-action${isRecording ? ' is-recording' : ''}`}
            disabled={!canRecord && !isRecording}
            onClick={() => {
              triggerHaptic(isRecording ? 'success' : 'toggle');
              onToggleRecording();
              if (!isRecording) setOpen(false);
            }}
          >
            {isRecording
              ? `Stop & save ${videoLabel}`
              : canRecord
                ? `Record ${videoLabel}`
                : 'Recording unavailable'}
          </button>
        </div>
      )}
    </div>
  );
}
