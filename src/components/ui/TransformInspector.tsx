import { useEffect, useMemo, useState } from 'react';
import type { Object3D } from 'three';
import {
  applyTransformValues,
  degreesToRadians,
  formatTransformSnippet,
  radiansToDegrees,
  roundTransform,
  type TransformMode,
  type TransformValues,
} from '../../types/transformEditor';

interface TransformInspectorProps {
  enabled: boolean;
  selectedId: string | null;
  selectedLabel: string | null;
  selectedObject: Object3D | null;
  mode: TransformMode;
  values: TransformValues | null;
  onModeChange: (mode: TransformMode) => void;
  onValuesChange: (id: string, values: TransformValues) => void;
  onClearSelection: () => void;
  onClose: () => void;
}

type AxisField = 'x' | 'y' | 'z';

const MODE_LABELS: Record<TransformMode, string> = {
  translate: 'Move',
  rotate: 'Rotate',
  scale: 'Scale',
};

const MODE_SHORTCUTS: Record<TransformMode, string> = {
  translate: 'G',
  rotate: 'R',
  scale: 'S',
};

const VectorRow = ({
  label,
  values,
  step,
  onChange,
}: {
  label: string;
  values: [number, number, number];
  step: number;
  onChange: (axis: AxisField, value: number) => void;
}) => (
  <div className="liquid-transform-row">
    <span className="liquid-transform-row-label">{label}</span>
    {(['x', 'y', 'z'] as const).map((axis, index) => (
      <label key={`${label}-${axis}`} className="liquid-transform-field">
        <span>{axis.toUpperCase()}</span>
        <input
          type="number"
          step={step}
          value={Number(values[index].toFixed(4))}
          onChange={(event) => onChange(axis, Number(event.target.value))}
        />
      </label>
    ))}
  </div>
);

export function TransformInspector({
  enabled,
  selectedId,
  selectedLabel,
  selectedObject,
  mode,
  values,
  onModeChange,
  onValuesChange,
  onClearSelection,
  onClose,
}: TransformInspectorProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');

  useEffect(() => {
    if (!enabled) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'g') onModeChange('translate');
      if (key === 'r') onModeChange('rotate');
      if (key === 's') onModeChange('scale');
      if (key === 'escape') onClearSelection();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onClearSelection, onModeChange]);

  const displayRotation = useMemo(() => {
    if (!values) return null;
    return values.rotation.map(radiansToDegrees) as TransformValues['rotation'];
  }, [values]);

  if (!enabled) return null;

  const updateValues = (next: TransformValues) => {
    if (!selectedId || !selectedObject) return;
    const rounded = roundTransform(next);
    applyTransformValues(selectedObject, rounded);
    onValuesChange(selectedId, rounded);
  };

  const handleLocationChange = (axis: AxisField, value: number) => {
    if (!values) return;
    const index = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const position = [...values.position] as TransformValues['position'];
    position[index] = value;
    updateValues({ ...values, position });
  };

  const handleRotationChange = (axis: AxisField, degrees: number) => {
    if (!values) return;
    const index = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const rotation = [...values.rotation] as TransformValues['rotation'];
    rotation[index] = degreesToRadians(degrees);
    updateValues({ ...values, rotation });
  };

  const handleScaleChange = (axis: AxisField, value: number) => {
    if (!values) return;
    const index = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const scale = [...values.scale] as TransformValues['scale'];
    scale[index] = value;
    updateValues({ ...values, scale });
  };

  const handleCopy = async () => {
    if (!selectedId || !selectedLabel || !values) return;
    const snippet = formatTransformSnippet(selectedId, selectedLabel, values);
    try {
      await navigator.clipboard.writeText(snippet);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 1600);
    } catch {
      setCopyState('idle');
    }
  };

  return (
    <aside className="liquid-transform liquid-glass" aria-label="Transform editor">
      <div className="liquid-transform-header">
        <div>
          <p className="liquid-transform-kicker">Transform editor</p>
          <p className="liquid-transform-title">
            {selectedLabel ?? 'Click a part'}
          </p>
        </div>
        <button
          type="button"
          className="liquid-transform-close"
          aria-label="Close transform editor"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="liquid-transform-modes" role="group" aria-label="Transform mode">
        {(Object.keys(MODE_LABELS) as TransformMode[]).map((item) => (
          <button
            key={item}
            type="button"
            className={`liquid-transform-mode${mode === item ? ' is-active' : ''}`}
            aria-pressed={mode === item}
            onClick={() => onModeChange(item)}
          >
            {MODE_LABELS[item]}
            <span>{MODE_SHORTCUTS[item]}</span>
          </button>
        ))}
      </div>

      {values && displayRotation ? (
        <>
          <VectorRow label="Location" values={values.position} step={0.001} onChange={handleLocationChange} />
          <VectorRow label="Rotation" values={displayRotation} step={0.1} onChange={handleRotationChange} />
          <VectorRow label="Scale" values={values.scale} step={0.01} onChange={handleScaleChange} />

          <div className="liquid-transform-actions">
            <button type="button" className="liquid-transform-action" onClick={() => void handleCopy()}>
              {copyState === 'copied' ? 'Copied' : 'Copy values'}
            </button>
            <button type="button" className="liquid-transform-action" onClick={onClearSelection}>
              Deselect
            </button>
          </div>
        </>
      ) : (
        <p className="liquid-transform-hint">
          Tap any part while the box is closed. Use the gizmo or type values like Blender.
        </p>
      )}
    </aside>
  );
}
