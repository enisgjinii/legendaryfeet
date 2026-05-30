import * as THREE from 'three';
import { TransformControls } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import type { TransformMode, TransformValues } from '../../types/transformEditor';
import { readTransformValues } from '../../types/transformEditor';

interface TransformGizmoProps {
  object: THREE.Object3D | null;
  mode: TransformMode;
  onDraggingChange: (dragging: boolean) => void;
  onTransformChange: (values: TransformValues) => void;
}

type DraggingChangedEvent = {
  value: boolean;
};

type TransformControlsRef = {
  addEventListener: (type: 'dragging-changed', listener: (event: DraggingChangedEvent) => void) => void;
  removeEventListener: (type: 'dragging-changed', listener: (event: DraggingChangedEvent) => void) => void;
};

export function TransformGizmo({
  object,
  mode,
  onDraggingChange,
  onTransformChange,
}: TransformGizmoProps) {
  const controlsRef = useRef<TransformControlsRef | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return undefined;

    const handleDraggingChanged = (event: DraggingChangedEvent) => {
      onDraggingChange(event.value);
    };

    controls.addEventListener('dragging-changed', handleDraggingChanged);
    return () => controls.removeEventListener('dragging-changed', handleDraggingChanged);
  }, [onDraggingChange]);

  if (!object) return null;

  return (
    <TransformControls
      ref={controlsRef as never}
      object={object}
      mode={mode}
      size={0.72}
      onObjectChange={() => {
        onTransformChange(readTransformValues(object));
      }}
    />
  );
}
