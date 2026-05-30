import { useEffect, useId, useRef, useState } from 'react';
import {
  BACKGROUND_LABELS,
  BACKGROUND_PRESETS,
  type BackgroundPresetId,
} from '../../types/viewer';
import type { ImageExportFormat, ModelExportPose, VideoExportFormat } from '../../utils/export';

interface LiquidOptionsProps {
  background: BackgroundPresetId;
  canExportModel: boolean;
  canRecord: boolean;
  canUseTransformEditor: boolean;
  isExportingModel: boolean;
  isRecording: boolean;
  isRotationEnabled: boolean;
  isTransformEditorEnabled: boolean;
  preferredVideoFormat: VideoExportFormat;
  onBackgroundChange: (id: BackgroundPresetId) => void;
  onExportImage: (format: ImageExportFormat) => void;
  onExportModel: (pose: ModelExportPose) => void;
  onToggleRecording: () => void;
  onToggleRotation: () => void;
  onToggleTransformEditor: () => void;
}

const IMAGE_EXPORTS: Array<{ format: ImageExportFormat; label: string }> = [
  { format: 'png', label: 'PNG' },
  { format: 'jpeg', label: 'JPG' },
  { format: 'webp', label: 'WebP' },
];

export function LiquidOptions({
  background,
  canExportModel,
  canRecord,
  canUseTransformEditor,
  isExportingModel,
  isRecording,
  isRotationEnabled,
  isTransformEditorEnabled,
  preferredVideoFormat,
  onBackgroundChange,
  onExportImage,
  onExportModel,
  onToggleRecording,
  onToggleRotation,
  onToggleTransformEditor,
}: LiquidOptionsProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const videoLabel = preferredVideoFormat.toUpperCase();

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
        onClick={() => setOpen((current) => !current)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="8" cy="3.5" r="1.35" fill="currentColor" />
          <circle cx="8" cy="8" r="1.35" fill="currentColor" />
          <circle cx="8" cy="12.5" r="1.35" fill="currentColor" />
        </svg>
      </button>

      {open && (
        <div id={menuId} className="liquid-options-menu liquid-glass" role="menu">
          <p className="liquid-options-heading">Background</p>
          <div className="liquid-options-segment" role="group" aria-label="Background">
            {(Object.keys(BACKGROUND_PRESETS) as BackgroundPresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={background === id}
                className={`liquid-options-chip${background === id ? ' is-active' : ''}`}
                onClick={() => onBackgroundChange(id)}
              >
                {BACKGROUND_LABELS[id]}
              </button>
            ))}
          </div>

          <div className="liquid-options-row">
            <span className="liquid-options-label">Idle spin</span>
            <button
              type="button"
              role="menuitem"
              className={`liquid-options-toggle${isRotationEnabled ? ' is-on' : ''}`}
              aria-pressed={isRotationEnabled}
              onClick={onToggleRotation}
            >
              <span className="liquid-options-toggle-knob" />
            </button>
          </div>

          <div className="liquid-options-row">
            <span className="liquid-options-label">Transform editor</span>
            <button
              type="button"
              role="menuitem"
              className={`liquid-options-toggle${isTransformEditorEnabled ? ' is-on' : ''}`}
              aria-pressed={isTransformEditorEnabled}
              disabled={!canUseTransformEditor}
              onClick={onToggleTransformEditor}
            >
              <span className="liquid-options-toggle-knob" />
            </button>
          </div>

          <p className="liquid-options-heading">Export 3D model</p>
          <div className="liquid-options-segment" role="group" aria-label="Export 3D model">
            <button
              type="button"
              role="menuitem"
              className="liquid-options-chip"
              disabled={!canExportModel || isExportingModel}
              onClick={() => {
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
