import * as THREE from 'three';

export type TransformMode = 'translate' | 'rotate' | 'scale';

export type TransformValues = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
};

export const readTransformValues = (object: THREE.Object3D): TransformValues => ({
  position: [object.position.x, object.position.y, object.position.z],
  rotation: [object.rotation.x, object.rotation.y, object.rotation.z],
  scale: [object.scale.x, object.scale.y, object.scale.z],
});

export const applyTransformValues = (object: THREE.Object3D, values: TransformValues) => {
  object.position.set(...values.position);
  object.rotation.set(...values.rotation);
  object.scale.set(...values.scale);
};

export const roundTransform = (values: TransformValues, digits = 6): TransformValues => ({
  position: values.position.map((value) => Number(value.toFixed(digits))) as TransformValues['position'],
  rotation: values.rotation.map((value) => Number(value.toFixed(digits))) as TransformValues['rotation'],
  scale: values.scale.map((value) => Number(value.toFixed(digits))) as TransformValues['scale'],
});

export const formatTransformSnippet = (
  id: string,
  label: string,
  values: TransformValues,
): string => {
  const rounded = roundTransform(values);
  return [
    `// ${label} (${id})`,
    `position: [${rounded.position.join(', ')}],`,
    `rotation: [${rounded.rotation.join(', ')}],`,
    `scale: [${rounded.scale.join(', ')}],`,
  ].join('\n');
};

export const radiansToDegrees = (radians: number) => (radians * 180) / Math.PI;

export const degreesToRadians = (degrees: number) => (degrees * Math.PI) / 180;
