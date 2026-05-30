import * as THREE from 'three';
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import gsap from 'gsap';
import { useSound } from '../../hooks/useSound';
import { useVibration } from '../../hooks/useVibration';
import { exportObjectAsGlb, type ModelExportPose } from '../../utils/export';
import { resolveSupplySelectionPose } from '../../utils/supplyCollision';
import type { TransformValues } from '../../types/transformEditor';
import type { ViewerState } from './SceneCanvas';
import { DEFAULT_LID_TUNING } from './lidTuning';

type MeshNode = THREE.Mesh;

type GLTFResult = {
  nodes: {
    GlueStick: MeshNode;
    Latch_Left: MeshNode;
    Latch_Right: MeshNode;
    Hinge_left: MeshNode;
    Hinge_Right: MeshNode;
    Handle_connection_Right: MeshNode;
    Hinge_Lock_left: MeshNode;
    Hinge_Lock_right: MeshNode;
    Handle_Grip: MeshNode;
    Handle_connection_left: MeshNode;
    Handle_Hinge_left: MeshNode;
    Handle_Hinge_right: MeshNode;
    'Latch_Right.001': MeshNode;
    'Latch_Left.001': MeshNode;
    Lid: MeshNode;
    Base: MeshNode;
    tray_two: MeshNode;
    tray_one: MeshNode;
    Botton_hinge_Left: MeshNode;
    Botton_hinge_Right: MeshNode;
    WaterColor: MeshNode;
    PaintBrush: MeshNode;
    colored_pencils: MeshNode;
    Sharpener: MeshNode;
    CRAYONS: MeshNode;
    oil_pastels: MeshNode;
    PlasticGlass: MeshNode;
    Ruler: MeshNode;
    MARKERS: MeshNode;
    Eraser: MeshNode;
    Paper_clips: MeshNode;
  };
  materials: {
    GlueStick: THREE.MeshStandardMaterial;
    Hinge_Latch: THREE.MeshStandardMaterial;
    Base_Lid: THREE.MeshStandardMaterial;
    tray: THREE.MeshStandardMaterial;
    TopTrayItems: THREE.MeshStandardMaterial;
    CRAYON_OIL: THREE.MeshStandardMaterial;
    PlasticGlass: THREE.MeshStandardMaterial;
    MARKERS: THREE.MeshStandardMaterial;
  };
};

interface AssetModelProps {
  src?: string;
  soundSrc?: string;
  lidTuning?: LidTuning;
  rotationEnabled?: boolean;
  transformEditMode?: boolean;
  transformOverrides?: Record<string, TransformValues>;
  exportApiRef?: RefObject<AssetModelHandle | null>;
  onOpen?: () => void;
  onClose?: () => void;
  onSupplyTargetClear?: () => void;
  onSupplyTarget?: (target: SupplyTarget) => void;
  onStateChange?: (state: ViewerState) => void;
  onTransformSelect?: (id: string, label: string, object: THREE.Object3D) => void;
}

export type AssetModelHandle = {
  exportGlb: (pose: ModelExportPose) => Promise<void>;
};

type InteractionState = 'closed' | 'opening' | 'open' | 'closing';
type SupplyTargetId =
  | 'coloredPencils'
  | 'crayons'
  | 'eraser'
  | 'glue'
  | 'markers'
  | 'oilPastels'
  | 'paintBrush'
  | 'paperClips'
  | 'plasticGlass'
  | 'ruler'
  | 'sharpener'
  | 'tray'
  | 'watercolor';

export type SupplyTarget = {
  id: SupplyTargetId;
  label: string;
  object: THREE.Object3D;
};

export type LidTuning = {
  hingePosition: [number, number, number];
  closedPosition: [number, number, number];
  closedRotation: number;
  openRotation: number;
  bottomHingeLeftRotation: [number, number, number];
  bottomHingeRightRotation: [number, number, number];
  bottomHingeLeftYOffset: number;
  bottomHingeRightYOffset: number;
};

type MeshSpec = {
  mesh?: MeshNode;
  material: THREE.Material;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  transformOverride?: TransformValues;
  onClick?: (event: ThreeEvent<MouseEvent>) => void;
};

const mergeTransform = (
  defaults: {
    position: [number, number, number];
    rotation?: [number, number, number];
    scale?: [number, number, number];
  },
  override?: TransformValues,
) => ({
  position: override?.position ?? defaults.position,
  rotation: override?.rotation ?? defaults.rotation ?? [0, 0, 0] as [number, number, number],
  scale: override?.scale ?? defaults.scale ?? [1, 1, 1] as [number, number, number],
});

type SupplyHoverTarget = {
  id: SupplyTargetId;
  object: THREE.Object3D;
  restingX: number;
  restingY: number;
  restingZ: number;
};

const POS = {
  base: [0, 0.00899727363139391, 0.00006998330354690552],
  bottomHingeLeft: [-0.13609696924686432, 0.01813346892595291, -0.11571620404720306],
  bottomHingeRight: [0.13605478405952454, 0.01813346892595291, -0.11571620404720306],
  coloredPencils: [0.016118846833705902, 0.0842912495136261, -0.12141828238964081],
  crayons: [0.00014540180563926697, 0.012841472402215004, -0.06387462466955185],
  eraser: [0.1424666792154312, 0.01226116344332695, 0.05460464581847191],
  glue: [0.16171620786190033, 0.010603824630379677, 0.056829240173101425],
  handleConnectionLeft: [-0.04865485429763794, 0.2432549148797989, -0.12151011824607849],
  handleConnectionRight: [0.03401178866624832, 0.2432549148797989, -0.12151011824607849],
  handleGrip: [0.010178599506616592, 0.25195035338401794, -0.12147350609302521],
  handleHingeLeft: [-0.048404961824417114, 0.24429671466350555, -0.1257166564464569],
  handleHingeRight: [0.034089475870132446, 0.24409696459770203, -0.11734940111637115],
  hingeLeft: [-0.1362493634223938, 0.24560637772083282, -0.11998827755451202],
  hingeLockLeft: [-0.1362973004579544, 0.24570277333259583, -0.1199813261628151],
  hingeLockRight: [0.13642920553684235, 0.24564652144908905, -0.1199813261628151],
  hingeRight: [0.13638126850128174, 0.24560637772083282, -0.11998827755451202],
  latchLeft: [-0.1362552046775818, 0.009978469461202621, 0.11469803750514984],
  latchLeftLock: [-0.13614916801452637, 0.0107121542096138, 0.1114521473646164],
  latchRight: [0.13638709485530853, 0.009978469461202621, 0.11469803750514984],
  latchRightLock: [0.13638709485530853, 0.009978469461202621, 0.11145877838134766],
  lid: [-0.14382804930210114, 0.018139474093914032, -0.11303006857633591],
  markers: [-0.021206889301538467, 0.012290030717849731, 0.06371377408504486],
  oilPastels: [-0.00010428018867969513, 0.012841496616601944, -0.0006813008803874254],
  paintBrush: [0.0882902592420578, 0.18838585913181305, -0.12141832709312439],
  paperClips: [0.1525919884443283, 0.01194745022803545, 0.09347425401210785],
  plasticGlass: [-0.0705350711941719, 0.18854157626628876, -0.11831890046596527],
  ruler: [-0.15669173002243042, 0.10507603734731674, -0.1204434335231781],
  sharpener: [-0.15927281975746155, 0.2074076235294342, -0.12019999325275421],
  trayOne: [0, 0.1308785080909729, -0.12172666192054749],
  trayTwo: [0.0000652167946100235, 0.012194788083434105, -0.0038500167429447174],
  waterColor: [-0.07058486342430115, 0.1885608434677124, -0.12458634376525879],
} satisfies Record<string, [number, number, number]>;

const CLOSED_ROOT_ROTATION = { x: -0.18, y: 0.06, z: 0 };
const OPEN_ROOT_ROTATION = { x: 0.12, y: Math.PI * 0.14, z: 0 };
const SELECTED_SUPPLY_LIFT = 0.012;
const SELECTED_SUPPLY_FORWARD_OFFSET = 0.036;
const SUPPLY_COLLISION_CLEARANCE = 0.01;
const SUPPLY_SELECT_DURATION = 0.34;

const SUPPLY_NEIGHBOR_IDS: Partial<Record<SupplyTargetId, SupplyTargetId[]>> = {
  crayons: ['oilPastels', 'markers'],
  oilPastels: ['crayons', 'markers'],
  markers: ['crayons', 'oilPastels', 'glue', 'eraser', 'paperClips'],
  glue: ['markers', 'eraser', 'paperClips'],
  eraser: ['markers', 'glue', 'paperClips'],
  paperClips: ['markers', 'glue', 'eraser'],
  watercolor: ['plasticGlass', 'paintBrush'],
  plasticGlass: ['watercolor', 'paintBrush', 'coloredPencils'],
  paintBrush: ['watercolor', 'plasticGlass', 'coloredPencils', 'sharpener'],
  coloredPencils: ['watercolor', 'plasticGlass', 'paintBrush', 'sharpener'],
  sharpener: ['coloredPencils', 'paintBrush', 'plasticGlass'],
  ruler: ['coloredPencils', 'sharpener'],
};

type LidSupplyId = 'watercolor' | 'plasticGlass' | 'paintBrush' | 'coloredPencils' | 'sharpener' | 'ruler';

const CLOSED_HINGE_LOCK_LEFT = {
  position: [-0.1373, 0.2277, -0.001] as [number, number, number],
  rotation: [3.237586, 0, 3.141593] as [number, number, number],
  scale: [1, 1, 1] as [number, number, number],
};

const CLOSED_HINGE_LOCK_RIGHT = {
  position: [0.1373, 0.2277, -0.001] as [number, number, number],
  rotation: [3.237586, 0, 3.141593] as [number, number, number],
  scale: [1, 1, 1] as [number, number, number],
};

const CLOSED_BOTTOM_HINGE_LEFT = {
  position: [-0.1361, 0.0211, -0.113] as [number, number, number],
  rotation: [1.570796, 0, -0.028142] as [number, number, number],
  scale: [1, 1, 1] as [number, number, number],
};

const CLOSED_BOTTOM_HINGE_RIGHT = {
  position: [0.1361, 0.0211, -0.113] as [number, number, number],
  rotation: [1.570796, 0, 0.028142] as [number, number, number],
  scale: [1, 1, 1] as [number, number, number],
};

const LID_SUPPLY_OPEN_OFFSETS: Record<LidSupplyId, { y: number; z: number; rotZ: number }> = {
  watercolor: { y: 0.014, z: 0.018, rotZ: 0 },
  plasticGlass: { y: 0.0165, z: 0.02, rotZ: 0 },
  paintBrush: { y: 0.019, z: 0.022, rotZ: 0.018 },
  coloredPencils: { y: 0.019, z: 0.022, rotZ: 0.018 },
  sharpener: { y: 0.024, z: 0.026, rotZ: 0 },
  ruler: { y: 0.0265, z: 0.028, rotZ: 0 },
};

const getLidOpenResting = (
  id: LidSupplyId,
  rel: [number, number, number],
) => ({
  restingX: rel[0],
  restingY: rel[1] + LID_SUPPLY_OPEN_OFFSETS[id].y,
  restingZ: rel[2] + LID_SUPPLY_OPEN_OFFSETS[id].z,
});

type ObjectSnapshot = {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
};

const snapshotObject = (object: THREE.Object3D): ObjectSnapshot => ({
  position: object.position.clone(),
  rotation: object.rotation.clone(),
  scale: object.scale.clone(),
});

const restoreObject = (object: THREE.Object3D, snapshot: ObjectSnapshot) => {
  object.position.copy(snapshot.position);
  object.rotation.copy(snapshot.rotation);
  object.scale.copy(snapshot.scale);
};

const ModelMesh = forwardRef<THREE.Mesh, MeshSpec>(function ModelMesh(
  {
    mesh,
    material,
    position,
    rotation,
    scale,
    transformOverride,
    onClick,
  },
  ref,
) {
  if (!mesh) return null;

  const resolved = mergeTransform(
    { position, rotation, scale: scale ?? [1, 1, 1] },
    transformOverride,
  );

  return (
    <mesh
      ref={ref}
      geometry={mesh.geometry}
      material={material}
      position={resolved.position}
      rotation={resolved.rotation}
      scale={resolved.scale}
      onClick={onClick}
      castShadow
      receiveShadow
    />
  );
});

export function AssetModel({
  src = '/model/ASSET.glb',
  soundSrc,
  lidTuning = DEFAULT_LID_TUNING,
  rotationEnabled = true,
  transformEditMode = false,
  transformOverrides,
  exportApiRef,
  onOpen,
  onClose,
  onSupplyTargetClear,
  onSupplyTarget,
  onStateChange,
  onTransformSelect,
}: AssetModelProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const lidAssemblyRef = useRef<THREE.Group>(null!);
  const latchLeftRef = useRef<THREE.Mesh>(null!);
  const latchRightRef = useRef<THREE.Mesh>(null!);
  const crayonsRef = useRef<THREE.Mesh>(null!);
  const oilPastelsRef = useRef<THREE.Mesh>(null!);
  const markersRef = useRef<THREE.Mesh>(null!);
  const glueRef = useRef<THREE.Mesh>(null!);
  const eraserRef = useRef<THREE.Mesh>(null!);
  const paperClipsRef = useRef<THREE.Mesh>(null!);
  const waterRef = useRef<THREE.Mesh>(null!);
  const plasticGlassRef = useRef<THREE.Mesh>(null!);
  const paintBrushRef = useRef<THREE.Mesh>(null!);
  const coloredPencilsRef = useRef<THREE.Mesh>(null!);
  const sharpenerRef = useRef<THREE.Mesh>(null!);
  const rulerRef = useRef<THREE.Mesh>(null!);

  const idleActive = useRef(true);
  const isHovered = useRef(false);
  const masterTlRef = useRef<gsap.core.Timeline | null>(null);
  const stateRef = useRef<InteractionState>('closed');
  const selectedSupplyTweenRef = useRef<gsap.core.Tween | null>(null);
  const selectedSupplyTargetIdRef = useRef<SupplyTargetId | null>(null);

  const [hovered, setHovered] = useState(false);
  const [selectedSupplyTargetId, setSelectedSupplyTargetId] = useState<SupplyTargetId | null>(null);

  const { nodes, materials } = useGLTF(src) as unknown as GLTFResult;
  const { camera, size } = useThree();
  const relativeTo = useCallback((
    position: [number, number, number],
    pivot: [number, number, number],
  ): [number, number, number] => [
    position[0] - pivot[0],
    position[1] - pivot[1],
    position[2] - pivot[2],
  ], []);
  const lidRelPos = useMemo(() => ({
    coloredPencils: relativeTo(POS.coloredPencils, lidTuning.hingePosition),
    paintBrush: relativeTo(POS.paintBrush, lidTuning.hingePosition),
    plasticGlass: relativeTo(POS.plasticGlass, lidTuning.hingePosition),
    ruler: relativeTo(POS.ruler, lidTuning.hingePosition),
    sharpener: relativeTo(POS.sharpener, lidTuning.hingePosition),
    trayOne: relativeTo(POS.trayOne, lidTuning.hingePosition),
    waterColor: relativeTo(POS.waterColor, lidTuning.hingePosition),
    lid: relativeTo(POS.lid, lidTuning.hingePosition),
    hingeLeft: relativeTo(POS.hingeLeft, lidTuning.hingePosition),
    hingeRight: relativeTo(POS.hingeRight, lidTuning.hingePosition),
    hingeLockLeft: relativeTo(POS.hingeLockLeft, lidTuning.hingePosition),
    hingeLockRight: relativeTo(POS.hingeLockRight, lidTuning.hingePosition),
    handleConnectionLeft: relativeTo(POS.handleConnectionLeft, lidTuning.hingePosition),
    handleConnectionRight: relativeTo(POS.handleConnectionRight, lidTuning.hingePosition),
    handleHingeLeft: relativeTo(POS.handleHingeLeft, lidTuning.hingePosition),
    handleHingeRight: relativeTo(POS.handleHingeRight, lidTuning.hingePosition),
    handleGrip: relativeTo(POS.handleGrip, lidTuning.hingePosition),
  }), [lidTuning.hingePosition, relativeTo]);

  const { play: playSound } = useSound(soundSrc);
  const { vibrate } = useVibration([60, 40, 90]);

  useEffect(() => {
    onStateChange?.('ready');
    return () => onStateChange?.('closed');
  }, [onStateChange]);

  const setInteractionState = useCallback((nextState: InteractionState) => {
    stateRef.current = nextState;
    onStateChange?.(nextState);
  }, [onStateChange]);

  useEffect(() => {
    if (!hovered) return undefined;
    const previousCursor = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = previousCursor;
    };
  }, [hovered]);

  const onPointerOver = useCallback(() => {
    isHovered.current = true;
    setHovered(true);
  }, []);

  const onPointerOut = useCallback(() => {
    isHovered.current = false;
    setHovered(false);
  }, []);

  const resetMovingParts = useCallback(() => {
    selectedSupplyTweenRef.current?.kill();
    latchLeftRef.current.position.set(...POS.latchLeft);
    latchRightRef.current.position.set(...POS.latchRight);
    lidAssemblyRef.current.position.set(...lidTuning.closedPosition);
    lidAssemblyRef.current.rotation.set(lidTuning.closedRotation, 0, 0);
    crayonsRef.current.position.set(...POS.crayons);
    crayonsRef.current.rotation.set(0, 0, 0);
    oilPastelsRef.current.position.set(...POS.oilPastels);
    oilPastelsRef.current.rotation.set(0, 0, 0);
    markersRef.current.position.set(...POS.markers);
    markersRef.current.rotation.set(0, 0, 0);
    glueRef.current.position.set(...POS.glue);
    glueRef.current.rotation.set(0, 0, 0);
    eraserRef.current.position.set(...POS.eraser);
    eraserRef.current.rotation.set(0, 0, 0);
    paperClipsRef.current.position.set(...POS.paperClips);
    paperClipsRef.current.rotation.set(0, 0, 0);
    waterRef.current.position.set(...lidRelPos.waterColor);
    waterRef.current.rotation.set(0, 0, 0);
    plasticGlassRef.current.position.set(...lidRelPos.plasticGlass);
    plasticGlassRef.current.rotation.set(0, 0, 0);
    paintBrushRef.current.position.set(...lidRelPos.paintBrush);
    paintBrushRef.current.rotation.set(0, 0, 0);
    coloredPencilsRef.current.position.set(...lidRelPos.coloredPencils);
    coloredPencilsRef.current.rotation.set(0, 0, 0);
    sharpenerRef.current.position.set(...lidRelPos.sharpener);
    sharpenerRef.current.rotation.set(0, 0, 0);
    rulerRef.current.position.set(...lidRelPos.ruler);
    rulerRef.current.rotation.set(0, 0, 0);
  }, [lidRelPos, lidTuning.closedPosition, lidTuning.closedRotation]);

  const applyClosedExportPose = useCallback(() => {
    resetMovingParts();
    groupRef.current.rotation.set(CLOSED_ROOT_ROTATION.x, CLOSED_ROOT_ROTATION.y, CLOSED_ROOT_ROTATION.z);
    groupRef.current.position.set(0, 0, 0);
    groupRef.current.scale.set(1, 1, 1);
  }, [resetMovingParts]);

  const applyOpenExportPose = useCallback(() => {
    resetMovingParts();
    lidAssemblyRef.current.rotation.set(lidTuning.openRotation, 0, 0);
    lidAssemblyRef.current.position.set(...lidTuning.hingePosition);

    crayonsRef.current.position.set(POS.crayons[0], POS.crayons[1] + 0.03, POS.crayons[2] + 0.035);
    markersRef.current.position.set(POS.markers[0], POS.markers[1] + 0.036, POS.markers[2] + 0.04);
    oilPastelsRef.current.position.set(POS.oilPastels[0], POS.oilPastels[1] + 0.026, POS.oilPastels[2] + 0.03);
    glueRef.current.position.set(POS.glue[0], POS.glue[1] + 0.025, POS.glue[2] + 0.024);
    eraserRef.current.position.set(POS.eraser[0], POS.eraser[1] + 0.031, POS.eraser[2] + 0.028);
    paperClipsRef.current.position.set(POS.paperClips[0], POS.paperClips[1] + 0.037, POS.paperClips[2] + 0.032);

    const openLidItems: Array<{ ref: typeof waterRef; id: LidSupplyId; rel: [number, number, number] }> = [
      { ref: waterRef, id: 'watercolor', rel: lidRelPos.waterColor },
      { ref: plasticGlassRef, id: 'plasticGlass', rel: lidRelPos.plasticGlass },
      { ref: paintBrushRef, id: 'paintBrush', rel: lidRelPos.paintBrush },
      { ref: coloredPencilsRef, id: 'coloredPencils', rel: lidRelPos.coloredPencils },
      { ref: sharpenerRef, id: 'sharpener', rel: lidRelPos.sharpener },
      { ref: rulerRef, id: 'ruler', rel: lidRelPos.ruler },
    ];

    openLidItems.forEach(({ ref, id, rel }) => {
      const offset = LID_SUPPLY_OPEN_OFFSETS[id];
      ref.current.position.set(rel[0], rel[1] + offset.y, rel[2] + offset.z);
      ref.current.rotation.set(0, 0, offset.rotZ);
    });

    groupRef.current.rotation.set(OPEN_ROOT_ROTATION.x, OPEN_ROOT_ROTATION.y, OPEN_ROOT_ROTATION.z);
    groupRef.current.position.set(0, 0.08, 0);
    groupRef.current.scale.set(1, 1, 1);
  }, [lidRelPos, lidTuning.hingePosition, lidTuning.openRotation, resetMovingParts]);

  const exportGlb = useCallback(async (pose: ModelExportPose) => {
    masterTlRef.current?.kill();
    selectedSupplyTweenRef.current?.kill();

    const supplyRefs = [
      crayonsRef,
      oilPastelsRef,
      markersRef,
      glueRef,
      eraserRef,
      paperClipsRef,
      waterRef,
      plasticGlassRef,
      paintBrushRef,
      coloredPencilsRef,
      sharpenerRef,
      rulerRef,
    ];

    const snapshots = {
      group: snapshotObject(groupRef.current),
      lid: snapshotObject(lidAssemblyRef.current),
      latches: [snapshotObject(latchLeftRef.current), snapshotObject(latchRightRef.current)],
      supplies: supplyRefs.map((ref) => snapshotObject(ref.current)),
    };

    try {
      if (pose === 'closed') {
        applyClosedExportPose();
      } else {
        applyOpenExportPose();
      }

      groupRef.current.updateMatrixWorld(true);
      await exportObjectAsGlb(groupRef.current, `painter-pals-${pose}.glb`);
    } finally {
      restoreObject(groupRef.current, snapshots.group);
      restoreObject(lidAssemblyRef.current, snapshots.lid);
      restoreObject(latchLeftRef.current, snapshots.latches[0]!);
      restoreObject(latchRightRef.current, snapshots.latches[1]!);
      supplyRefs.forEach((ref, index) => {
        restoreObject(ref.current, snapshots.supplies[index]!);
      });
      groupRef.current.updateMatrixWorld(true);
    }
  }, [applyClosedExportPose, applyOpenExportPose]);

  useEffect(() => {
    if (!exportApiRef) return undefined;
    exportApiRef.current = { exportGlb };
    return () => {
      exportApiRef.current = null;
    };
  }, [exportApiRef, exportGlb]);

  const getSupplyTargets = useCallback((): SupplyHoverTarget[] => [
    { id: 'crayons', object: crayonsRef.current, restingX: POS.crayons[0], restingY: POS.crayons[1] + 0.03, restingZ: POS.crayons[2] + 0.035 },
    { id: 'oilPastels', object: oilPastelsRef.current, restingX: POS.oilPastels[0], restingY: POS.oilPastels[1] + 0.026, restingZ: POS.oilPastels[2] + 0.03 },
    { id: 'markers', object: markersRef.current, restingX: POS.markers[0], restingY: POS.markers[1] + 0.036, restingZ: POS.markers[2] + 0.04 },
    { id: 'glue', object: glueRef.current, restingX: POS.glue[0], restingY: POS.glue[1] + 0.025, restingZ: POS.glue[2] + 0.024 },
    { id: 'eraser', object: eraserRef.current, restingX: POS.eraser[0], restingY: POS.eraser[1] + 0.031, restingZ: POS.eraser[2] + 0.028 },
    { id: 'paperClips', object: paperClipsRef.current, restingX: POS.paperClips[0], restingY: POS.paperClips[1] + 0.037, restingZ: POS.paperClips[2] + 0.032 },
    { id: 'watercolor', object: waterRef.current, ...getLidOpenResting('watercolor', lidRelPos.waterColor) },
    { id: 'plasticGlass', object: plasticGlassRef.current, ...getLidOpenResting('plasticGlass', lidRelPos.plasticGlass) },
    { id: 'paintBrush', object: paintBrushRef.current, ...getLidOpenResting('paintBrush', lidRelPos.paintBrush) },
    { id: 'coloredPencils', object: coloredPencilsRef.current, ...getLidOpenResting('coloredPencils', lidRelPos.coloredPencils) },
    { id: 'sharpener', object: sharpenerRef.current, ...getLidOpenResting('sharpener', lidRelPos.sharpener) },
    { id: 'ruler', object: rulerRef.current, ...getLidOpenResting('ruler', lidRelPos.ruler) },
  ], [lidRelPos]);

  const restoreSupplyTargets = useCallback((
    timeline: gsap.core.Timeline,
    position = 0,
  ) => {
    const supplyTargets = getSupplyTargets();

    timeline.to(
      supplyTargets.map((target) => target.object.position),
      {
        x: (index) => supplyTargets[index]?.restingX ?? 0,
        y: (index) => supplyTargets[index]?.restingY ?? 0,
        z: (index) => supplyTargets[index]?.restingZ ?? 0,
        duration: 0.32,
        ease: 'power3.out',
        overwrite: 'auto',
      },
      position,
    );
  }, [getSupplyTargets]);

  useEffect(() => {
    resetMovingParts();
  }, [resetMovingParts]);

  useEffect(() => {
    selectedSupplyTargetIdRef.current = selectedSupplyTargetId;
  }, [selectedSupplyTargetId]);

  const handleOpen = useCallback(() => {
    if (stateRef.current !== 'closed') return;

    setSelectedSupplyTargetId(null);
    setInteractionState('opening');
    idleActive.current = false;
    playSound();
    vibrate();
    onOpen?.();

    masterTlRef.current?.kill();

    const isMobile = size.width < 600;
    const targetScale = isMobile ? 3.35 : 4.75;
    const tl = gsap.timeline({
      paused: true,
      defaults: { overwrite: 'auto' },
      onComplete: () => setInteractionState('open'),
    });

    tl.to([latchLeftRef.current.position, latchRightRef.current.position], {
      y: POS.latchLeft[1] + 0.01,
      duration: 0.18,
      ease: 'back.out(2)',
    });

    tl.to([latchLeftRef.current.position, latchRightRef.current.position], {
      y: POS.latchLeft[1],
      duration: 0.16,
      ease: 'power2.out',
    });

    tl.to(lidAssemblyRef.current.rotation, {
      x: lidTuning.openRotation,
      duration: 0.82,
      ease: 'power3.inOut',
    }, '-=0.06');

    tl.to(lidAssemblyRef.current.position, {
      x: lidTuning.hingePosition[0],
      y: lidTuning.hingePosition[1],
      z: lidTuning.hingePosition[2],
      duration: 0.82,
      ease: 'power3.inOut',
    }, '<');

    tl.to(groupRef.current.rotation, {
      x: OPEN_ROOT_ROTATION.x,
      y: OPEN_ROOT_ROTATION.y,
      z: OPEN_ROOT_ROTATION.z,
      duration: 0.75,
      ease: 'power3.out',
    }, '-=0.52');

    tl.to(groupRef.current.scale, {
      x: targetScale,
      y: targetScale,
      z: targetScale,
      duration: 0.75,
      ease: 'power2.out',
    }, '<');

    tl.to(groupRef.current.position, {
      y: 0.08,
      duration: 0.75,
      ease: 'power2.out',
    }, '<');

    tl.to(camera.position, {
      x: 0,
      y: 1.12,
      z: 3.75,
      duration: 0.85,
      ease: 'power2.inOut',
    }, '<');

    tl.to(crayonsRef.current.position, {
      y: POS.crayons[1] + 0.03,
      z: POS.crayons[2] + 0.035,
      duration: 0.44,
      ease: 'back.out(1.4)',
    }, '-=0.18');

    tl.to(markersRef.current.position, {
      y: POS.markers[1] + 0.036,
      z: POS.markers[2] + 0.04,
      duration: 0.44,
      ease: 'back.out(1.4)',
    }, '<+0.04');

    tl.to(oilPastelsRef.current.position, {
      y: POS.oilPastels[1] + 0.026,
      z: POS.oilPastels[2] + 0.03,
      duration: 0.4,
      ease: 'back.out(1.35)',
    }, '<+0.04');

    tl.to([glueRef.current.position, eraserRef.current.position, paperClipsRef.current.position], {
      y: (index, target) => target.y + 0.025 + index * 0.006,
      z: (index, target) => target.z + 0.024 + index * 0.004,
      duration: 0.38,
      stagger: 0.035,
      ease: 'back.out(1.25)',
    }, '<+0.03');

    const openLidItems: Array<{
      ref: typeof waterRef;
      id: LidSupplyId;
      rel: [number, number, number];
    }> = [
      { ref: waterRef, id: 'watercolor', rel: lidRelPos.waterColor },
      { ref: plasticGlassRef, id: 'plasticGlass', rel: lidRelPos.plasticGlass },
      { ref: paintBrushRef, id: 'paintBrush', rel: lidRelPos.paintBrush },
      { ref: coloredPencilsRef, id: 'coloredPencils', rel: lidRelPos.coloredPencils },
      { ref: sharpenerRef, id: 'sharpener', rel: lidRelPos.sharpener },
      { ref: rulerRef, id: 'ruler', rel: lidRelPos.ruler },
    ];

    openLidItems.forEach(({ ref, id, rel }, index) => {
      const offset = LID_SUPPLY_OPEN_OFFSETS[id];
      const at = index === 0 ? '<' : `<+${index * 0.025}`;

      tl.to(ref.current.position, {
        y: rel[1] + offset.y,
        z: rel[2] + offset.z,
        duration: 0.42,
        ease: 'back.out(1.25)',
      }, at);

      if (offset.rotZ !== 0) {
        tl.to(ref.current.rotation, {
          z: offset.rotZ,
          duration: 0.42,
          ease: 'power2.out',
        }, at);
      }
    });

    tl.to([
      crayonsRef.current.rotation,
      oilPastelsRef.current.rotation,
      markersRef.current.rotation,
      glueRef.current.rotation,
    ], {
      z: (index) => [-0.025, 0.018, 0.026, -0.018][index] ?? 0,
      duration: 0.42,
      ease: 'power2.out',
    }, '<');

    masterTlRef.current = tl;
    tl.play(0);
  }, [camera, lidRelPos, lidTuning.hingePosition, lidTuning.openRotation, onOpen, playSound, setInteractionState, size.width, vibrate]);

  const handleClose = useCallback(() => {
    if (stateRef.current !== 'open') return;

    setSelectedSupplyTargetId(null);
    setInteractionState('closing');
    playSound();
    vibrate();
    onClose?.();

    masterTlRef.current?.kill();
    selectedSupplyTweenRef.current?.kill();

    const isMobile = size.width < 600;
    const baseScale = isMobile ? 3.1 : 4.25;
    const tl = gsap.timeline({
      paused: true,
      defaults: { overwrite: 'auto' },
      onComplete: () => {
        resetMovingParts();
        setInteractionState('closed');
        idleActive.current = true;
      },
    });

    restoreSupplyTargets(tl, 0);

    tl.to(lidAssemblyRef.current.rotation, {
      x: lidTuning.closedRotation,
      duration: 0.72,
      ease: 'power3.inOut',
    }, '>-0.02');

    tl.to(lidAssemblyRef.current.position, {
      x: lidTuning.closedPosition[0],
      y: lidTuning.closedPosition[1],
      z: lidTuning.closedPosition[2],
      duration: 0.72,
      ease: 'power3.inOut',
    }, '<');

    tl.to(groupRef.current.scale, {
      x: baseScale,
      y: baseScale,
      z: baseScale,
      duration: 0.62,
      ease: 'power2.inOut',
    }, '<');

    tl.to(groupRef.current.position, {
      y: 0,
      duration: 0.62,
      ease: 'power2.inOut',
    }, '<');

    tl.to(camera.position, {
      x: 0,
      y: 1,
      z: 3.65,
      duration: 0.72,
      ease: 'power2.inOut',
    }, '<');

    tl.to(groupRef.current.rotation, {
      x: CLOSED_ROOT_ROTATION.x,
      y: CLOSED_ROOT_ROTATION.y,
      z: CLOSED_ROOT_ROTATION.z,
      duration: 0.62,
      ease: 'power2.inOut',
    }, '<');

    masterTlRef.current = tl;
    tl.play(0);
  }, [camera, lidTuning.closedPosition, lidTuning.closedRotation, onClose, playSound, resetMovingParts, restoreSupplyTargets, setInteractionState, size.width, vibrate]);

  const handleToggle = useCallback(() => {
    if (stateRef.current === 'closed') {
      handleOpen();
      return;
    }

    if (stateRef.current === 'open') {
      handleClose();
    }
  }, [handleClose, handleOpen]);

  const handleSupplyTarget = useCallback((
    event: ThreeEvent<MouseEvent>,
    id: SupplyTargetId,
    label: string,
  ) => {
    event.stopPropagation();
    if (stateRef.current !== 'open') {
      handleToggle();
      return;
    }
    if (selectedSupplyTargetIdRef.current === id) {
      onSupplyTargetClear?.();
      setSelectedSupplyTargetId(null);
      return;
    }

    onSupplyTarget?.({ id, label, object: event.object });
    setSelectedSupplyTargetId(id);
  }, [handleToggle, onSupplyTarget, onSupplyTargetClear]);

  const handleEditableSelect = useCallback((
    event: ThreeEvent<MouseEvent>,
    id: string,
    label: string,
    onSelect?: (event: ThreeEvent<MouseEvent>) => void,
  ) => {
    event.stopPropagation();

    if (transformEditMode && stateRef.current === 'closed') {
      onTransformSelect?.(id, label, event.object);
      return;
    }

    onSelect?.(event);
  }, [onTransformSelect, transformEditMode]);

  useEffect(() => {
    if (stateRef.current !== 'open') return;

    selectedSupplyTweenRef.current?.kill();

    const supplyTargets = getSupplyTargets();
    const selectedTarget = supplyTargets.find((target) => target.id === selectedSupplyTargetId);
    const currentPositions = supplyTargets.map((target) => target.object.position.clone());

    let selectedPose: { x: number; y: number; z: number } | null = null;

    if (selectedTarget) {
      const neighborIds = new Set(SUPPLY_NEIGHBOR_IDS[selectedTarget.id] ?? []);
      const neighbors = supplyTargets
        .filter((target) => target.id !== selectedTarget.id && neighborIds.has(target.id))
        .map((target) => target.object);

      const startPose = {
        x: selectedTarget.restingX,
        y: selectedTarget.restingY + SELECTED_SUPPLY_LIFT,
        z: selectedTarget.restingZ + SELECTED_SUPPLY_FORWARD_OFFSET,
      };

      selectedPose = resolveSupplySelectionPose(
        selectedTarget.object,
        neighbors,
        groupRef.current,
        startPose,
        {
          clearance: SUPPLY_COLLISION_CLEARANCE,
          maxLift: 0.024,
          maxSlide: 0.055,
          minZ: startPose.z,
        },
      );
    }

    supplyTargets.forEach((target, index) => {
      const currentPosition = currentPositions[index];
      if (!currentPosition) return;
      target.object.position.copy(currentPosition);
    });

    selectedSupplyTweenRef.current = gsap.to(
      supplyTargets.map((target) => target.object.position),
      {
        x: (index) => {
          const target = supplyTargets[index];
          if (target?.id === selectedSupplyTargetId && selectedPose) return selectedPose.x;
          return target?.restingX ?? 0;
        },
        y: (index) => {
          const target = supplyTargets[index];
          if (target?.id === selectedSupplyTargetId && selectedPose) return selectedPose.y;
          return target?.restingY ?? 0;
        },
        z: (index) => {
          const target = supplyTargets[index];
          if (target?.id === selectedSupplyTargetId && selectedPose) return selectedPose.z;
          return target?.restingZ ?? 0;
        },
        duration: SUPPLY_SELECT_DURATION,
        ease: 'power3.out',
        overwrite: 'auto',
      },
    );
  }, [getSupplyTargets, selectedSupplyTargetId]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (idleActive.current && rotationEnabled && !transformEditMode) {
      const speedMul = isHovered.current ? 0.15 : 1;
      groupRef.current.rotation.y += delta * 0.16 * speedMul;
      groupRef.current.rotation.x =
        CLOSED_ROOT_ROTATION.x + Math.sin(state.clock.elapsedTime * 0.4) * 0.025 * speedMul;
      groupRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 0.55) * 0.035 * speedMul;
    }

    if (isHovered.current && idleActive.current && rotationEnabled) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.04 + 0.06;
      materials.Base_Lid.emissive?.setScalar(pulse);
      materials.tray.emissive?.setScalar(pulse * 0.5);
    } else {
      materials.Base_Lid.emissive?.setScalar(0);
      materials.tray.emissive?.setScalar(0);
    }

  });

  useEffect(() => {
    return () => {
      masterTlRef.current?.kill();
      selectedSupplyTweenRef.current?.kill();
    };
  }, []);

  const isMobile = size.width < 600;
  const baseScale = isMobile ? 3.1 : 4.25;
  const rootTransform = mergeTransform(
    {
      position: [0, 0, 0],
      rotation: [CLOSED_ROOT_ROTATION.x, CLOSED_ROOT_ROTATION.y, CLOSED_ROOT_ROTATION.z],
      scale: [baseScale, baseScale, baseScale],
    },
    transformOverrides?.rootGroup,
  );
  const lidAssemblyTransform = mergeTransform(
    {
      position: lidTuning.closedPosition,
      rotation: [lidTuning.closedRotation, 0, 0],
      scale: [1, 1, 1],
    },
    transformOverrides?.lidAssembly,
  );
  const getOverride = (id: string) => transformOverrides?.[id];

  return (
    <group
      ref={groupRef}
      onClick={(event) => {
        event.stopPropagation();
        if (transformEditMode && stateRef.current === 'closed') {
          onTransformSelect?.('rootGroup', 'Root group', groupRef.current);
          return;
        }
        handleToggle();
      }}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      dispose={null}
      position={rootTransform.position}
      rotation={rootTransform.rotation}
      scale={rootTransform.scale}
    >
      <ModelMesh
        mesh={nodes.Base}
        material={materials.Base_Lid}
        position={POS.base}
        transformOverride={getOverride('base')}
        onClick={(event) => handleEditableSelect(event, 'base', 'Base')}
      />
      <ModelMesh
        mesh={nodes.tray_two}
        material={materials.tray}
        position={POS.trayTwo}
        transformOverride={getOverride('trayTwo')}
        onClick={(event) => handleEditableSelect(event, 'trayTwo', 'Tray', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'tray', 'Tray');
        })}
      />
      <ModelMesh
        mesh={nodes.Botton_hinge_Left}
        material={materials.Hinge_Latch}
        position={CLOSED_BOTTOM_HINGE_LEFT.position}
        rotation={CLOSED_BOTTOM_HINGE_LEFT.rotation}
        scale={CLOSED_BOTTOM_HINGE_LEFT.scale}
        transformOverride={getOverride('bottomHingeLeft')}
        onClick={(event) => handleEditableSelect(event, 'bottomHingeLeft', 'Bottom hinge left')}
      />
      <ModelMesh
        mesh={nodes.Botton_hinge_Right}
        material={materials.Hinge_Latch}
        position={CLOSED_BOTTOM_HINGE_RIGHT.position}
        rotation={CLOSED_BOTTOM_HINGE_RIGHT.rotation}
        scale={CLOSED_BOTTOM_HINGE_RIGHT.scale}
        transformOverride={getOverride('bottomHingeRight')}
        onClick={(event) => handleEditableSelect(event, 'bottomHingeRight', 'Bottom hinge right')}
      />

      <ModelMesh
        ref={crayonsRef}
        mesh={nodes.CRAYONS}
        material={materials.CRAYON_OIL}
        position={POS.crayons}
        transformOverride={getOverride('crayons')}
        onClick={(event) => handleEditableSelect(event, 'crayons', 'Crayons', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'crayons', 'Crayons');
        })}
      />
      <ModelMesh
        ref={markersRef}
        mesh={nodes.MARKERS}
        material={materials.MARKERS}
        position={POS.markers}
        transformOverride={getOverride('markers')}
        onClick={(event) => handleEditableSelect(event, 'markers', 'Markers', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'markers', 'Markers');
        })}
      />
      <ModelMesh
        ref={glueRef}
        mesh={nodes.GlueStick}
        material={materials.GlueStick}
        position={POS.glue}
        transformOverride={getOverride('glue')}
        onClick={(event) => handleEditableSelect(event, 'glue', 'Glue stick', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'glue', 'Glue stick');
        })}
      />
      <ModelMesh
        ref={oilPastelsRef}
        mesh={nodes.oil_pastels}
        material={materials.CRAYON_OIL}
        position={POS.oilPastels}
        transformOverride={getOverride('oilPastels')}
        onClick={(event) => handleEditableSelect(event, 'oilPastels', 'Oil pastels', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'oilPastels', 'Oil pastels');
        })}
      />
      <ModelMesh
        ref={eraserRef}
        mesh={nodes.Eraser}
        material={materials.TopTrayItems}
        position={POS.eraser}
        transformOverride={getOverride('eraser')}
        onClick={(event) => handleEditableSelect(event, 'eraser', 'Eraser', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'eraser', 'Eraser');
        })}
      />
      <ModelMesh
        ref={paperClipsRef}
        mesh={nodes.Paper_clips}
        material={materials.TopTrayItems}
        position={POS.paperClips}
        transformOverride={getOverride('paperClips')}
        onClick={(event) => handleEditableSelect(event, 'paperClips', 'Paper clips', (clickEvent) => {
          handleSupplyTarget(clickEvent, 'paperClips', 'Paper clips');
        })}
      />

      <ModelMesh
        ref={latchLeftRef}
        mesh={nodes.Latch_Left}
        material={materials.Hinge_Latch}
        position={POS.latchLeft}
        transformOverride={getOverride('latchLeft')}
        onClick={(event) => handleEditableSelect(event, 'latchLeft', 'Latch left')}
      />
      <ModelMesh
        ref={latchRightRef}
        mesh={nodes.Latch_Right}
        material={materials.Hinge_Latch}
        position={POS.latchRight}
        transformOverride={getOverride('latchRight')}
        onClick={(event) => handleEditableSelect(event, 'latchRight', 'Latch right')}
      />
      <ModelMesh
        mesh={nodes['Latch_Left.001']}
        material={materials.Hinge_Latch}
        position={POS.latchLeftLock}
        transformOverride={getOverride('latchLeftLock')}
        onClick={(event) => handleEditableSelect(event, 'latchLeftLock', 'Latch left lock')}
      />
      <ModelMesh
        mesh={nodes['Latch_Right.001']}
        material={materials.Hinge_Latch}
        position={POS.latchRightLock}
        transformOverride={getOverride('latchRightLock')}
        onClick={(event) => handleEditableSelect(event, 'latchRightLock', 'Latch right lock')}
      />

      <group
        ref={lidAssemblyRef}
        position={lidAssemblyTransform.position}
        rotation={lidAssemblyTransform.rotation}
        scale={lidAssemblyTransform.scale}
        onClick={(event) => handleEditableSelect(event, 'lidAssembly', 'Lid assembly')}
      >
        <ModelMesh
          mesh={nodes.Lid}
          material={materials.Base_Lid}
          position={lidRelPos.lid}
          transformOverride={getOverride('lid')}
          onClick={(event) => handleEditableSelect(event, 'lid', 'Lid')}
        />
        <ModelMesh
          mesh={nodes.tray_one}
          material={materials.tray}
          position={lidRelPos.trayOne}
          transformOverride={getOverride('trayOne')}
          onClick={(event) => handleEditableSelect(event, 'trayOne', 'Tray one')}
        />
        <ModelMesh
          mesh={nodes.Hinge_left}
          material={materials.Hinge_Latch}
          position={lidRelPos.hingeLeft}
          transformOverride={getOverride('hingeLeft')}
          onClick={(event) => handleEditableSelect(event, 'hingeLeft', 'Hinge left')}
        />
        <ModelMesh
          mesh={nodes.Hinge_Right}
          material={materials.Hinge_Latch}
          position={lidRelPos.hingeRight}
          transformOverride={getOverride('hingeRight')}
          onClick={(event) => handleEditableSelect(event, 'hingeRight', 'Hinge right')}
        />
        <ModelMesh
          mesh={nodes.Hinge_Lock_left}
          material={materials.Hinge_Latch}
          position={CLOSED_HINGE_LOCK_LEFT.position}
          rotation={CLOSED_HINGE_LOCK_LEFT.rotation}
          scale={CLOSED_HINGE_LOCK_LEFT.scale}
          transformOverride={getOverride('hingeLockLeft')}
          onClick={(event) => handleEditableSelect(event, 'hingeLockLeft', 'Hinge lock left')}
        />
        <ModelMesh
          mesh={nodes.Hinge_Lock_right}
          material={materials.Hinge_Latch}
          position={CLOSED_HINGE_LOCK_RIGHT.position}
          rotation={CLOSED_HINGE_LOCK_RIGHT.rotation}
          scale={CLOSED_HINGE_LOCK_RIGHT.scale}
          transformOverride={getOverride('hingeLockRight')}
          onClick={(event) => handleEditableSelect(event, 'hingeLockRight', 'Hinge lock right')}
        />
        <ModelMesh
          mesh={nodes.Handle_connection_left}
          material={materials.Hinge_Latch}
          position={lidRelPos.handleConnectionLeft}
          transformOverride={getOverride('handleConnectionLeft')}
          onClick={(event) => handleEditableSelect(event, 'handleConnectionLeft', 'Handle connection left')}
        />
        <ModelMesh
          mesh={nodes.Handle_connection_Right}
          material={materials.Hinge_Latch}
          position={lidRelPos.handleConnectionRight}
          transformOverride={getOverride('handleConnectionRight')}
          onClick={(event) => handleEditableSelect(event, 'handleConnectionRight', 'Handle connection right')}
        />
        <ModelMesh
          mesh={nodes.Handle_Hinge_left}
          material={materials.Hinge_Latch}
          position={lidRelPos.handleHingeLeft}
          transformOverride={getOverride('handleHingeLeft')}
          onClick={(event) => handleEditableSelect(event, 'handleHingeLeft', 'Handle hinge left')}
        />
        <ModelMesh
          mesh={nodes.Handle_Hinge_right}
          material={materials.Hinge_Latch}
          position={lidRelPos.handleHingeRight}
          transformOverride={getOverride('handleHingeRight')}
          onClick={(event) => handleEditableSelect(event, 'handleHingeRight', 'Handle hinge right')}
        />
        <ModelMesh
          mesh={nodes.Handle_Grip}
          material={materials.Base_Lid}
          position={lidRelPos.handleGrip}
          transformOverride={getOverride('handleGrip')}
          onClick={(event) => handleEditableSelect(event, 'handleGrip', 'Handle grip')}
        />
        <ModelMesh
          ref={waterRef}
          mesh={nodes.WaterColor}
          material={materials.TopTrayItems}
          position={lidRelPos.waterColor}
          transformOverride={getOverride('watercolor')}
          onClick={(event) => handleEditableSelect(event, 'watercolor', 'Watercolor', (clickEvent) => {
            handleSupplyTarget(clickEvent, 'watercolor', 'Watercolor');
          })}
        />
        <ModelMesh
          ref={plasticGlassRef}
          mesh={nodes.PlasticGlass}
          material={materials.PlasticGlass}
          position={lidRelPos.plasticGlass}
          transformOverride={getOverride('plasticGlass')}
          onClick={(event) => handleEditableSelect(event, 'plasticGlass', 'Plastic glass', (clickEvent) => {
            handleSupplyTarget(clickEvent, 'plasticGlass', 'Plastic glass');
          })}
        />
        <ModelMesh
          ref={paintBrushRef}
          mesh={nodes.PaintBrush}
          material={materials.TopTrayItems}
          position={lidRelPos.paintBrush}
          transformOverride={getOverride('paintBrush')}
          onClick={(event) => handleEditableSelect(event, 'paintBrush', 'Paint brush', (clickEvent) => {
            handleSupplyTarget(clickEvent, 'paintBrush', 'Paint brush');
          })}
        />
        <ModelMesh
          ref={coloredPencilsRef}
          mesh={nodes.colored_pencils}
          material={materials.TopTrayItems}
          position={lidRelPos.coloredPencils}
          transformOverride={getOverride('coloredPencils')}
          onClick={(event) => handleEditableSelect(event, 'coloredPencils', 'Colored pencils', (clickEvent) => {
            handleSupplyTarget(clickEvent, 'coloredPencils', 'Colored pencils');
          })}
        />
        <ModelMesh
          ref={sharpenerRef}
          mesh={nodes.Sharpener}
          material={materials.TopTrayItems}
          position={lidRelPos.sharpener}
          transformOverride={getOverride('sharpener')}
          onClick={(event) => handleEditableSelect(event, 'sharpener', 'Sharpener', (clickEvent) => {
            handleSupplyTarget(clickEvent, 'sharpener', 'Sharpener');
          })}
        />
        <ModelMesh
          ref={rulerRef}
          mesh={nodes.Ruler}
          material={materials.TopTrayItems}
          position={lidRelPos.ruler}
          transformOverride={getOverride('ruler')}
          onClick={(event) => handleEditableSelect(event, 'ruler', 'Ruler', (clickEvent) => {
            handleSupplyTarget(clickEvent, 'ruler', 'Ruler');
          })}
        />
      </group>
    </group>
  );
}

useGLTF.preload('/model/ASSET.glb');
