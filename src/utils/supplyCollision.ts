import * as THREE from 'three';

export type SupplyRestPose = {
  x: number;
  y: number;
  z: number;
};

type SeparationAxis = 'x' | 'y' | 'z';

type SeparationChoice = {
  axis: SeparationAxis;
  delta: number;
  cost: number;
};

export type ResolveSupplySelectionOptions = {
  clearance?: number;
  maxIterations?: number;
  /** Max rise above the requested start Y (world units). */
  maxLift?: number;
  /** Max horizontal slide from the requested start X/Z. */
  maxSlide?: number;
  /** Keeps “pop forward” selections from sliding back into the box on Z. */
  minZ?: number;
};

const tempCenterA = new THREE.Vector3();
const tempCenterB = new THREE.Vector3();

const clampPose = (
  position: THREE.Vector3,
  startPose: SupplyRestPose,
  maxLift: number,
  maxSlide: number,
  minZ?: number,
) => {
  position.y = THREE.MathUtils.clamp(position.y, startPose.y - 0.004, startPose.y + maxLift);
  position.x = THREE.MathUtils.clamp(position.x, startPose.x - maxSlide, startPose.x + maxSlide);
  position.z = THREE.MathUtils.clamp(position.z, startPose.z - maxSlide, startPose.z + maxSlide);
  if (minZ !== undefined) {
    position.z = Math.max(position.z, minZ);
  }
};

const getOverlap = (a: THREE.Box3, b: THREE.Box3) => {
  const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);

  if (overlapX <= 0 || overlapY <= 0 || overlapZ <= 0) return null;

  return { x: overlapX, y: overlapY, z: overlapZ };
};

const computeSeparationChoices = (
  selectedBox: THREE.Box3,
  otherBox: THREE.Box3,
  clearance: number,
  allowVertical: boolean,
  position: THREE.Vector3,
  minZ?: number,
): SeparationChoice[] => {
  const overlap = getOverlap(selectedBox, otherBox);
  if (!overlap) return [];

  selectedBox.getCenter(tempCenterA);
  otherBox.getCenter(tempCenterB);

  const choices: SeparationChoice[] = [];

  const addZChoice = (delta: number, cost: number) => {
    if (minZ !== undefined && position.z + delta < minZ) return;
    choices.push({ axis: 'z', delta, cost });
  };

  if (tempCenterA.z >= tempCenterB.z) {
    addZChoice(overlap.z + clearance, overlap.z * 0.78);
    addZChoice(-(overlap.z + clearance), overlap.z * 0.92);
  } else {
    addZChoice(-(overlap.z + clearance), overlap.z * 0.88);
    addZChoice(overlap.z + clearance, overlap.z * 0.98);
  }

  const xDelta = tempCenterA.x >= tempCenterB.x
    ? overlap.x + clearance
    : -(overlap.x + clearance);
  choices.push({ axis: 'x', delta: xDelta, cost: overlap.x * 0.82 });

  if (allowVertical) {
    choices.push({ axis: 'y', delta: overlap.y + clearance, cost: overlap.y * 1.35 });
  }

  return choices.sort((left, right) => left.cost - right.cost);
};

const applySeparation = (position: THREE.Vector3, choice: SeparationChoice) => {
  if (choice.axis === 'x') position.x += choice.delta;
  if (choice.axis === 'y') position.y += choice.delta;
  if (choice.axis === 'z') position.z += choice.delta;
};

const updateWorldBounds = (
  object: THREE.Object3D,
  root: THREE.Object3D,
  target: THREE.Box3,
  clearance: number,
) => {
  root.updateMatrixWorld(true);
  target.setFromObject(object).expandByScalar(clearance);
};

const resolvePass = (
  selectedObject: THREE.Object3D,
  neighbors: THREE.Object3D[],
  root: THREE.Object3D,
  position: THREE.Vector3,
  startPose: SupplyRestPose,
  selectedBounds: THREE.Box3,
  neighborBounds: THREE.Box3,
  {
    clearance,
    maxIterations,
    maxLift,
    maxSlide,
    minZ,
    allowVertical,
  }: Required<Omit<ResolveSupplySelectionOptions, 'minZ'>> & {
    minZ?: number;
    allowVertical: boolean;
  },
) => {
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    updateWorldBounds(selectedObject, root, selectedBounds, clearance);

    let resolvedStep = false;

    for (const neighbor of neighbors) {
      updateWorldBounds(neighbor, root, neighborBounds, clearance);
      if (!selectedBounds.intersectsBox(neighborBounds)) continue;

      const bestChoice = computeSeparationChoices(
        selectedBounds,
        neighborBounds,
        clearance,
        allowVertical,
        position,
        minZ,
      )[0];
      if (!bestChoice) continue;

      applySeparation(position, bestChoice);
      clampPose(position, startPose, maxLift, maxSlide, minZ);
      selectedObject.position.copy(position);
      resolvedStep = true;
      break;
    }

    if (!resolvedStep) break;
  }
};

export const resolveSupplySelectionPose = (
  selectedObject: THREE.Object3D,
  neighbors: THREE.Object3D[],
  root: THREE.Object3D,
  startPose: SupplyRestPose,
  {
    clearance = 0.01,
    maxIterations = 14,
    maxLift = 0.028,
    maxSlide = 0.07,
    minZ,
  }: ResolveSupplySelectionOptions = {},
): SupplyRestPose => {
  const options = { clearance, maxIterations, maxLift, maxSlide, minZ };
  const position = new THREE.Vector3(startPose.x, startPose.y, startPose.z);
  const selectedBounds = new THREE.Box3();
  const neighborBounds = new THREE.Box3();

  selectedObject.position.copy(position);
  root.updateMatrixWorld(true);

  resolvePass(
    selectedObject,
    neighbors,
    root,
    position,
    startPose,
    selectedBounds,
    neighborBounds,
    { ...options, allowVertical: false },
  );

  resolvePass(
    selectedObject,
    neighbors,
    root,
    position,
    startPose,
    selectedBounds,
    neighborBounds,
    { ...options, maxIterations: 4, allowVertical: true },
  );

  clampPose(position, startPose, maxLift, maxSlide, minZ);
  selectedObject.position.copy(position);
  root.updateMatrixWorld(true);

  return {
    x: position.x,
    y: position.y,
    z: position.z,
  };
};
