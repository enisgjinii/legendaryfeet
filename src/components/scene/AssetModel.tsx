import * as THREE from 'three';
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import gsap from 'gsap';
import { useSound } from '../../hooks/useSound';
import { useVibration } from '../../hooks/useVibration';
import { exportObjectAsGlb, type ModelExportPose } from '../../utils/export';
import { resolveSupplySelectionPose } from '../../utils/supplyCollision';
import {
  applyStaticPartPoses,
  CLOSED_STATIC_PART_POSES,
  getOpenStaticPartPoses,
  tweenStaticPartPoses,
} from './partPoses';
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
  soundEnabled?: boolean;
  hapticsEnabled?: boolean;
  exportApiRef?: RefObject<AssetModelHandle | null>;
  onOpen?: () => void;
  onClose?: () => void;
  onSupplyTargetClear?: () => void;
  onSupplyTarget?: (target: SupplyTarget) => void;
  onStateChange?: (state: ViewerState) => void;
}

export type AssetModelHandle = {
  exportGlb: (pose: ModelExportPose) => Promise<void>;
  openBox: () => void;
  closeBox: () => void;
  toggleBox: () => void;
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
  material?: THREE.Material | THREE.Material[];
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  onClick?: (event: ThreeEvent<MouseEvent>) => void;
};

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
  crayons: [0, 0.012841472402215004, -0.064],
  eraser: [0.141, 0.01226116344332695, 0.054],
  glue: [0.159, 0.010603824630379677, 0.056],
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
  markers: [0, 0.012290030717849731, 0.064],
  oilPastels: [0, 0.012841496616601944, 0],
  paintBrush: [0.0882902592420578, 0.18838585913181305, -0.12141832709312439],
  paperClips: [0.151, 0.01194745022803545, 0.091],
  plasticGlass: [-0.0705350711941719, 0.18854157626628876, -0.11831890046596527],
  ruler: [-0.15669173002243042, 0.1025, -0.1204434335231781],
  sharpener: [-0.15927281975746155, 0.2074076235294342, -0.12019999325275421],
  trayOne: [0, 0.1308785080909729, -0.12172666192054749],
  trayTwo: [0.0000652167946100235, 0.012194788083434105, -0.0038500167429447174],
  waterColor: [-0.07058486342430115, 0.1885608434677124, -0.12458634376525879],
} satisfies Record<string, [number, number, number]>;

const WATER_SET_CHILD_OFFSET: [number, number, number] = [
  POS.waterColor[0] - POS.plasticGlass[0],
  POS.waterColor[1] - POS.plasticGlass[1],
  POS.waterColor[2] - POS.plasticGlass[2],
];

/** Level hero pose so the kit presents flat and centered in the viewer. */
const CLOSED_ROOT_ROTATION = { x: 0, y: 0, z: 0 };
const OPEN_ROOT_ROTATION = { x: 0, y: 0, z: 0 };
const CLOSED_ROOT_POSITION_Y = -0.08;
const OPEN_ROOT_POSITION_Y = -0.16;
const CLOSED_IDLE_YAW_SPEED = 0.18;
const OPEN_SUPPLY_LIFT = 0.028;
const OPEN_SUPPLY_FORWARD = 0.032;
const MARKERS_OPEN_X_OFFSET = -0.01;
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
  watercolor: ['paintBrush'],
  paintBrush: ['watercolor', 'coloredPencils', 'sharpener'],
  coloredPencils: ['watercolor', 'paintBrush', 'sharpener'],
  sharpener: ['coloredPencils', 'paintBrush', 'watercolor'],
  ruler: ['coloredPencils', 'sharpener'],
};

type LidSupplyId = 'watercolor' | 'paintBrush' | 'coloredPencils' | 'sharpener' | 'ruler';

const LID_SUPPLY_OPEN_OFFSETS: Record<LidSupplyId, { y: number; z: number }> = {
  watercolor: { y: 0.019, z: 0.023 },
  paintBrush: { y: 0.019, z: 0.023 },
  coloredPencils: { y: 0.019, z: 0.023 },
  sharpener: { y: 0.021, z: 0.025 },
  ruler: { y: 0.021, z: 0.025 },
};

const getLidOpenResting = (
  id: LidSupplyId,
  rel: [number, number, number],
) => ({
  restingX: rel[0],
  restingY: rel[1] + LID_SUPPLY_OPEN_OFFSETS[id].y,
  restingZ: rel[2] + LID_SUPPLY_OPEN_OFFSETS[id].z,
});

const getBottomOpenResting = (pos: [number, number, number]) => ({
  restingX: pos[0],
  restingY: pos[1] + OPEN_SUPPLY_LIFT,
  restingZ: pos[2] + OPEN_SUPPLY_FORWARD,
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
  { mesh, material, position, rotation, scale, onClick },
  ref,
) {
  if (!mesh) return null;

  return (
    <mesh
      ref={ref}
      geometry={mesh.geometry}
      material={material}
      position={position}
      rotation={rotation}
      scale={scale}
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
  soundEnabled = true,
  hapticsEnabled = true,
  exportApiRef,
  onOpen,
  onClose,
  onSupplyTargetClear,
  onSupplyTarget,
  onStateChange,
}: AssetModelProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const lidAssemblyRef = useRef<THREE.Group>(null!);
  const latchLeftRef = useRef<THREE.Mesh>(null!);
  const latchRightRef = useRef<THREE.Mesh>(null!);
  const bottomHingeLeftRef = useRef<THREE.Mesh>(null!);
  const bottomHingeRightRef = useRef<THREE.Mesh>(null!);
  const hingeLockLeftRef = useRef<THREE.Mesh>(null!);
  const hingeLockRightRef = useRef<THREE.Mesh>(null!);
  const crayonsRef = useRef<THREE.Mesh>(null!);
  const oilPastelsRef = useRef<THREE.Mesh>(null!);
  const markersRef = useRef<THREE.Mesh>(null!);
  const glueRef = useRef<THREE.Mesh>(null!);
  const eraserRef = useRef<THREE.Mesh>(null!);
  const paperClipsRef = useRef<THREE.Mesh>(null!);
  const waterSetGroupRef = useRef<THREE.Group>(null!);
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

  useEffect(() => {
    Object.values(materials).forEach((material) => {
      if (!(material instanceof THREE.MeshStandardMaterial)) return;
      material.envMapIntensity = 1.2;
      material.roughness = Math.min(material.roughness, 0.68);
      material.metalness = Math.min(material.metalness, 0.12);
      material.needsUpdate = true;
    });
  }, [materials]);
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

  const openStaticPartPoses = useMemo(
    () => getOpenStaticPartPoses({
      bottomHingeLeft: POS.bottomHingeLeft,
      bottomHingeRight: POS.bottomHingeRight,
      hingeLockLeft: lidRelPos.hingeLockLeft,
      hingeLockRight: lidRelPos.hingeLockRight,
    }),
    [lidRelPos.hingeLockLeft, lidRelPos.hingeLockRight],
  );

  const getStaticPartObjects = useCallback(() => ({
    bottomHingeLeft: bottomHingeLeftRef.current,
    bottomHingeRight: bottomHingeRightRef.current,
    hingeLockLeft: hingeLockLeftRef.current,
    hingeLockRight: hingeLockRightRef.current,
  }), []);

  const applyClosedStaticPartPoses = useCallback(() => {
    applyStaticPartPoses(getStaticPartObjects(), CLOSED_STATIC_PART_POSES);
  }, [getStaticPartObjects]);

  const applyOpenStaticPartPoses = useCallback(() => {
    applyStaticPartPoses(getStaticPartObjects(), openStaticPartPoses);
  }, [getStaticPartObjects, openStaticPartPoses]);

  const { play: playSound } = useSound(soundSrc);
  const { vibrate } = useVibration();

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
    waterSetGroupRef.current.position.set(...lidRelPos.plasticGlass);
    waterSetGroupRef.current.rotation.set(0, 0, 0);
    paintBrushRef.current.position.set(...lidRelPos.paintBrush);
    paintBrushRef.current.rotation.set(0, 0, 0);
    coloredPencilsRef.current.position.set(...lidRelPos.coloredPencils);
    coloredPencilsRef.current.rotation.set(0, 0, 0);
    sharpenerRef.current.position.set(...lidRelPos.sharpener);
    sharpenerRef.current.rotation.set(0, 0, 0);
    rulerRef.current.position.set(...lidRelPos.ruler);
    rulerRef.current.rotation.set(0, 0, 0);
    applyClosedStaticPartPoses();
  }, [applyClosedStaticPartPoses, lidRelPos, lidTuning.closedPosition, lidTuning.closedRotation]);

  const applyClosedExportPose = useCallback(() => {
    resetMovingParts();
    groupRef.current.rotation.set(CLOSED_ROOT_ROTATION.x, CLOSED_ROOT_ROTATION.y, CLOSED_ROOT_ROTATION.z);
    groupRef.current.position.set(0, CLOSED_ROOT_POSITION_Y, 0);
    groupRef.current.scale.set(1, 1, 1);
  }, [resetMovingParts]);

  const applyOpenExportPose = useCallback(() => {
    resetMovingParts();
    lidAssemblyRef.current.rotation.set(lidTuning.openRotation, 0, 0);
    lidAssemblyRef.current.position.set(...lidTuning.hingePosition);

    const crayonsOpen = getBottomOpenResting(POS.crayons);
    const markersOpen = getBottomOpenResting(POS.markers);
    const oilOpen = getBottomOpenResting(POS.oilPastels);
    crayonsRef.current.position.set(crayonsOpen.restingX, crayonsOpen.restingY, crayonsOpen.restingZ);
    markersRef.current.position.set(markersOpen.restingX + MARKERS_OPEN_X_OFFSET, markersOpen.restingY, markersOpen.restingZ);
    oilPastelsRef.current.position.set(oilOpen.restingX, oilOpen.restingY, oilOpen.restingZ);
    glueRef.current.position.set(POS.glue[0], POS.glue[1] + OPEN_SUPPLY_LIFT, POS.glue[2] + OPEN_SUPPLY_FORWARD);
    eraserRef.current.position.set(POS.eraser[0], POS.eraser[1] + OPEN_SUPPLY_LIFT, POS.eraser[2] + OPEN_SUPPLY_FORWARD);
    paperClipsRef.current.position.set(POS.paperClips[0], POS.paperClips[1] + OPEN_SUPPLY_LIFT, POS.paperClips[2] + OPEN_SUPPLY_FORWARD);

    const openLidItems: Array<{ ref: RefObject<THREE.Object3D>; id: LidSupplyId; rel: [number, number, number] }> = [
      { ref: waterSetGroupRef, id: 'watercolor', rel: lidRelPos.plasticGlass },
      { ref: paintBrushRef, id: 'paintBrush', rel: lidRelPos.paintBrush },
      { ref: coloredPencilsRef, id: 'coloredPencils', rel: lidRelPos.coloredPencils },
      { ref: sharpenerRef, id: 'sharpener', rel: lidRelPos.sharpener },
      { ref: rulerRef, id: 'ruler', rel: lidRelPos.ruler },
    ];

    openLidItems.forEach(({ ref, id, rel }) => {
      const offset = LID_SUPPLY_OPEN_OFFSETS[id];
      ref.current.position.set(rel[0], rel[1] + offset.y, rel[2] + offset.z);
      ref.current.rotation.set(0, 0, 0);
    });

    applyOpenStaticPartPoses();

    groupRef.current.rotation.set(OPEN_ROOT_ROTATION.x, OPEN_ROOT_ROTATION.y, OPEN_ROOT_ROTATION.z);
    groupRef.current.position.set(0, OPEN_ROOT_POSITION_Y, 0);
    groupRef.current.scale.set(1, 1, 1);
  }, [applyOpenStaticPartPoses, lidRelPos, lidTuning.hingePosition, lidTuning.openRotation, resetMovingParts]);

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
      waterSetGroupRef,
      paintBrushRef,
      coloredPencilsRef,
      sharpenerRef,
      rulerRef,
    ];

    const staticPartRefs = [
      bottomHingeLeftRef,
      bottomHingeRightRef,
      hingeLockLeftRef,
      hingeLockRightRef,
    ];

    const snapshots = {
      group: snapshotObject(groupRef.current),
      lid: snapshotObject(lidAssemblyRef.current),
      latches: [snapshotObject(latchLeftRef.current), snapshotObject(latchRightRef.current)],
      staticParts: staticPartRefs.map((ref) => snapshotObject(ref.current)),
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
      staticPartRefs.forEach((ref, index) => {
        restoreObject(ref.current, snapshots.staticParts[index]!);
      });
      supplyRefs.forEach((ref, index) => {
        restoreObject(ref.current, snapshots.supplies[index]!);
      });
      groupRef.current.updateMatrixWorld(true);
    }
  }, [applyClosedExportPose, applyOpenExportPose]);

  const getClosedSupplyTargets = useCallback((): SupplyHoverTarget[] => [
    { id: 'crayons', object: crayonsRef.current, restingX: POS.crayons[0], restingY: POS.crayons[1], restingZ: POS.crayons[2] },
    { id: 'oilPastels', object: oilPastelsRef.current, restingX: POS.oilPastels[0], restingY: POS.oilPastels[1], restingZ: POS.oilPastels[2] },
    { id: 'markers', object: markersRef.current, restingX: POS.markers[0], restingY: POS.markers[1], restingZ: POS.markers[2] },
    { id: 'glue', object: glueRef.current, restingX: POS.glue[0], restingY: POS.glue[1], restingZ: POS.glue[2] },
    { id: 'eraser', object: eraserRef.current, restingX: POS.eraser[0], restingY: POS.eraser[1], restingZ: POS.eraser[2] },
    { id: 'paperClips', object: paperClipsRef.current, restingX: POS.paperClips[0], restingY: POS.paperClips[1], restingZ: POS.paperClips[2] },
    { id: 'watercolor', object: waterSetGroupRef.current, restingX: lidRelPos.plasticGlass[0], restingY: lidRelPos.plasticGlass[1], restingZ: lidRelPos.plasticGlass[2] },
    { id: 'paintBrush', object: paintBrushRef.current, restingX: lidRelPos.paintBrush[0], restingY: lidRelPos.paintBrush[1], restingZ: lidRelPos.paintBrush[2] },
    { id: 'coloredPencils', object: coloredPencilsRef.current, restingX: lidRelPos.coloredPencils[0], restingY: lidRelPos.coloredPencils[1], restingZ: lidRelPos.coloredPencils[2] },
    { id: 'sharpener', object: sharpenerRef.current, restingX: lidRelPos.sharpener[0], restingY: lidRelPos.sharpener[1], restingZ: lidRelPos.sharpener[2] },
    { id: 'ruler', object: rulerRef.current, restingX: lidRelPos.ruler[0], restingY: lidRelPos.ruler[1], restingZ: lidRelPos.ruler[2] },
  ], [lidRelPos]);

  const getSupplyTargets = useCallback((): SupplyHoverTarget[] => [
    { id: 'crayons', object: crayonsRef.current, ...getBottomOpenResting(POS.crayons) },
    { id: 'oilPastels', object: oilPastelsRef.current, ...getBottomOpenResting(POS.oilPastels) },
    {
      id: 'markers',
      object: markersRef.current,
      ...getBottomOpenResting(POS.markers),
      restingX: getBottomOpenResting(POS.markers).restingX + MARKERS_OPEN_X_OFFSET,
    },
    { id: 'glue', object: glueRef.current, restingX: POS.glue[0], restingY: POS.glue[1] + OPEN_SUPPLY_LIFT, restingZ: POS.glue[2] + OPEN_SUPPLY_FORWARD },
    { id: 'eraser', object: eraserRef.current, restingX: POS.eraser[0], restingY: POS.eraser[1] + OPEN_SUPPLY_LIFT, restingZ: POS.eraser[2] + OPEN_SUPPLY_FORWARD },
    { id: 'paperClips', object: paperClipsRef.current, restingX: POS.paperClips[0], restingY: POS.paperClips[1] + OPEN_SUPPLY_LIFT, restingZ: POS.paperClips[2] + OPEN_SUPPLY_FORWARD },
    { id: 'watercolor', object: waterSetGroupRef.current, ...getLidOpenResting('watercolor', lidRelPos.plasticGlass) },
    { id: 'paintBrush', object: paintBrushRef.current, ...getLidOpenResting('paintBrush', lidRelPos.paintBrush) },
    { id: 'coloredPencils', object: coloredPencilsRef.current, ...getLidOpenResting('coloredPencils', lidRelPos.coloredPencils) },
    { id: 'sharpener', object: sharpenerRef.current, ...getLidOpenResting('sharpener', lidRelPos.sharpener) },
    { id: 'ruler', object: rulerRef.current, ...getLidOpenResting('ruler', lidRelPos.ruler) },
  ], [lidRelPos]);

  const restoreSupplyTargets = useCallback((
    timeline: gsap.core.Timeline,
    position = 0,
    mode: 'open' | 'closed' = 'open',
  ) => {
    const supplyTargets = mode === 'closed' ? getClosedSupplyTargets() : getSupplyTargets();
    const duration = mode === 'closed' ? 0.72 : 0.32;

    timeline.to(
      supplyTargets.map((target) => target.object.position),
      {
        x: (index) => supplyTargets[index]?.restingX ?? 0,
        y: (index) => supplyTargets[index]?.restingY ?? 0,
        z: (index) => supplyTargets[index]?.restingZ ?? 0,
        duration,
        ease: 'power3.inOut',
        overwrite: 'auto',
      },
      position,
    );

    if (mode === 'closed') {
      timeline.to(
        supplyTargets.map((target) => target.object.rotation),
        {
          x: 0,
          y: 0,
          z: 0,
          duration,
          ease: 'power3.inOut',
          overwrite: 'auto',
        },
        position,
      );
    }
  }, [getClosedSupplyTargets, getSupplyTargets]);

  const finalizeClosedState = useCallback(() => {
    resetMovingParts();
    idleActive.current = true;
    setInteractionState('closed');
  }, [resetMovingParts, setInteractionState]);

  useEffect(() => {
    if (stateRef.current === 'closed') {
      resetMovingParts();
    }
  }, [resetMovingParts]);

  useEffect(() => {
    selectedSupplyTargetIdRef.current = selectedSupplyTargetId;
  }, [selectedSupplyTargetId]);

  const handleOpen = useCallback(() => {
    if (stateRef.current !== 'closed') return;

    setSelectedSupplyTargetId(null);
    onSupplyTargetClear?.();
    setInteractionState('opening');
    idleActive.current = false;
    if (soundEnabled) playSound();
    if (hapticsEnabled) vibrate('open');
    onOpen?.();

    masterTlRef.current?.kill();
    selectedSupplyTweenRef.current?.kill();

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

    tweenStaticPartPoses(tl, getStaticPartObjects(), openStaticPartPoses, '<');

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
      x: 0,
      y: OPEN_ROOT_POSITION_Y,
      z: 0,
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

    const crayonsOpen = getBottomOpenResting(POS.crayons);
    const markersOpen = getBottomOpenResting(POS.markers);
    const oilOpen = getBottomOpenResting(POS.oilPastels);

    tl.to(crayonsRef.current.position, {
      y: crayonsOpen.restingY,
      z: crayonsOpen.restingZ,
      duration: 0.44,
      ease: 'back.out(1.4)',
    }, '-=0.18');

    tl.to(markersRef.current.position, {
      x: markersOpen.restingX + MARKERS_OPEN_X_OFFSET,
      y: markersOpen.restingY,
      z: markersOpen.restingZ,
      duration: 0.44,
      ease: 'back.out(1.4)',
    }, '<');

    tl.to(oilPastelsRef.current.position, {
      y: oilOpen.restingY,
      z: oilOpen.restingZ,
      duration: 0.4,
      ease: 'back.out(1.35)',
    }, '<');

    tl.to([glueRef.current.position, eraserRef.current.position, paperClipsRef.current.position], {
      y: (_, target) => target.y + OPEN_SUPPLY_LIFT,
      z: (_, target) => target.z + OPEN_SUPPLY_FORWARD,
      duration: 0.38,
      stagger: 0.03,
      ease: 'back.out(1.25)',
    }, '<');

    const openLidItems: Array<{
      ref: RefObject<THREE.Object3D>;
      id: LidSupplyId;
      rel: [number, number, number];
    }> = [
      { ref: waterSetGroupRef, id: 'watercolor', rel: lidRelPos.plasticGlass },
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

    });

    masterTlRef.current = tl;
    tl.play(0);
  }, [camera, getStaticPartObjects, hapticsEnabled, lidRelPos, lidTuning.hingePosition, lidTuning.openRotation, onOpen, onSupplyTargetClear, openStaticPartPoses, playSound, setInteractionState, size.width, soundEnabled, vibrate]);

  const handleClose = useCallback(() => {
    if (stateRef.current !== 'open') return;

    setSelectedSupplyTargetId(null);
    onSupplyTargetClear?.();
    setInteractionState('closing');
    if (soundEnabled) playSound();
    if (hapticsEnabled) vibrate('close');
    onClose?.();

    masterTlRef.current?.kill();
    selectedSupplyTweenRef.current?.kill();

    const isMobile = size.width < 600;
    const baseScale = isMobile ? 3.1 : 4.25;
    const tl = gsap.timeline({
      paused: true,
      defaults: { overwrite: 'auto' },
      onComplete: finalizeClosedState,
      onInterrupt: finalizeClosedState,
    });

    restoreSupplyTargets(tl, 0, 'closed');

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

    tweenStaticPartPoses(tl, getStaticPartObjects(), CLOSED_STATIC_PART_POSES, '<');

    tl.to(groupRef.current.scale, {
      x: baseScale,
      y: baseScale,
      z: baseScale,
      duration: 0.62,
      ease: 'power2.inOut',
    }, '<');

    tl.to(groupRef.current.position, {
      x: 0,
      y: CLOSED_ROOT_POSITION_Y,
      z: 0,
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
  }, [camera, finalizeClosedState, getStaticPartObjects, hapticsEnabled, lidTuning.closedPosition, lidTuning.closedRotation, onClose, onSupplyTargetClear, playSound, restoreSupplyTargets, setInteractionState, size.width, soundEnabled, vibrate]);

  const handleToggle = useCallback(() => {
    if (stateRef.current === 'closed') {
      handleOpen();
      return;
    }

    if (stateRef.current === 'open') {
      handleClose();
    }
  }, [handleClose, handleOpen]);

  useEffect(() => {
    if (!exportApiRef) return undefined;
    exportApiRef.current = {
      exportGlb,
      openBox: handleOpen,
      closeBox: handleClose,
      toggleBox: handleToggle,
    };
    return () => {
      exportApiRef.current = null;
    };
  }, [exportApiRef, exportGlb, handleClose, handleOpen, handleToggle]);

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
      if (hapticsEnabled) vibrate('tap');
      onSupplyTargetClear?.();
      setSelectedSupplyTargetId(null);
      return;
    }

    if (hapticsEnabled) vibrate('select');
    onSupplyTarget?.({ id, label, object: event.object });
    setSelectedSupplyTargetId(id);
  }, [handleToggle, hapticsEnabled, onSupplyTarget, onSupplyTargetClear, vibrate]);

  useEffect(() => {
    selectedSupplyTweenRef.current?.kill();

    if (stateRef.current !== 'open') {
      return;
    }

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

    if (idleActive.current && rotationEnabled) {
      const speedMul = isHovered.current ? 0.2 : 1;
      groupRef.current.rotation.x = CLOSED_ROOT_ROTATION.x;
      groupRef.current.rotation.z = CLOSED_ROOT_ROTATION.z;
      groupRef.current.rotation.y += delta * CLOSED_IDLE_YAW_SPEED * speedMul;
      groupRef.current.position.x = 0;
      groupRef.current.position.y = CLOSED_ROOT_POSITION_Y;
      groupRef.current.position.z = 0;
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

  return (
    <group
      ref={groupRef}
      onClick={(event) => {
        event.stopPropagation();
        handleToggle();
      }}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      dispose={null}
      rotation={[CLOSED_ROOT_ROTATION.x, CLOSED_ROOT_ROTATION.y, CLOSED_ROOT_ROTATION.z]}
      position={[0, CLOSED_ROOT_POSITION_Y, 0]}
      scale={[baseScale, baseScale, baseScale]}
    >
      <ModelMesh mesh={nodes.Base} material={materials.Base_Lid} position={POS.base} />
      <ModelMesh
        mesh={nodes.tray_two}
        material={materials.tray}
        position={POS.trayTwo}
        onClick={(event) => handleSupplyTarget(event, 'tray', 'Tray')}
      />
      <ModelMesh
        ref={bottomHingeLeftRef}
        mesh={nodes.Botton_hinge_Left}
        material={materials.Hinge_Latch}
        position={CLOSED_STATIC_PART_POSES.bottomHingeLeft.position}
        rotation={CLOSED_STATIC_PART_POSES.bottomHingeLeft.rotation}
        scale={CLOSED_STATIC_PART_POSES.bottomHingeLeft.scale}
      />
      <ModelMesh
        ref={bottomHingeRightRef}
        mesh={nodes.Botton_hinge_Right}
        material={materials.Hinge_Latch}
        position={CLOSED_STATIC_PART_POSES.bottomHingeRight.position}
        rotation={CLOSED_STATIC_PART_POSES.bottomHingeRight.rotation}
        scale={CLOSED_STATIC_PART_POSES.bottomHingeRight.scale}
      />

      <ModelMesh
        ref={crayonsRef}
        mesh={nodes.CRAYONS}
        material={materials.CRAYON_OIL}
        position={POS.crayons}
        onClick={(event) => handleSupplyTarget(event, 'crayons', 'Crayons')}
      />
      <ModelMesh
        ref={markersRef}
        mesh={nodes.MARKERS}
        material={materials.MARKERS}
        position={POS.markers}
        onClick={(event) => handleSupplyTarget(event, 'markers', 'Markers')}
      />
      <ModelMesh
        ref={glueRef}
        mesh={nodes.GlueStick}
        material={materials.GlueStick}
        position={POS.glue}
        onClick={(event) => handleSupplyTarget(event, 'glue', 'Glue stick')}
      />
      <ModelMesh
        ref={oilPastelsRef}
        mesh={nodes.oil_pastels}
        material={materials.CRAYON_OIL}
        position={POS.oilPastels}
        onClick={(event) => handleSupplyTarget(event, 'oilPastels', 'Oil pastels')}
      />
      <ModelMesh
        ref={eraserRef}
        mesh={nodes.Eraser}
        material={materials.TopTrayItems}
        position={POS.eraser}
        onClick={(event) => handleSupplyTarget(event, 'eraser', 'Eraser')}
      />
      <ModelMesh
        ref={paperClipsRef}
        mesh={nodes.Paper_clips}
        material={materials.TopTrayItems}
        position={POS.paperClips}
        onClick={(event) => handleSupplyTarget(event, 'paperClips', 'Paper clips')}
      />

      <ModelMesh ref={latchLeftRef} mesh={nodes.Latch_Left} material={materials.Hinge_Latch} position={POS.latchLeft} />
      <ModelMesh ref={latchRightRef} mesh={nodes.Latch_Right} material={materials.Hinge_Latch} position={POS.latchRight} />
      <ModelMesh mesh={nodes['Latch_Left.001']} material={materials.Hinge_Latch} position={POS.latchLeftLock} />
      <ModelMesh mesh={nodes['Latch_Right.001']} material={materials.Hinge_Latch} position={POS.latchRightLock} />

      <group
        ref={lidAssemblyRef}
        position={lidTuning.closedPosition}
        rotation={[lidTuning.closedRotation, 0, 0]}
      >
        <ModelMesh mesh={nodes.Lid} material={materials.Base_Lid} position={lidRelPos.lid} />
        <ModelMesh mesh={nodes.tray_one} material={materials.tray} position={lidRelPos.trayOne} />
        <ModelMesh mesh={nodes.Hinge_left} material={materials.Hinge_Latch} position={lidRelPos.hingeLeft} />
        <ModelMesh mesh={nodes.Hinge_Right} material={materials.Hinge_Latch} position={lidRelPos.hingeRight} />
        <ModelMesh
          ref={hingeLockLeftRef}
          mesh={nodes.Hinge_Lock_left}
          material={materials.Hinge_Latch}
          position={CLOSED_STATIC_PART_POSES.hingeLockLeft.position}
          rotation={CLOSED_STATIC_PART_POSES.hingeLockLeft.rotation}
          scale={CLOSED_STATIC_PART_POSES.hingeLockLeft.scale}
        />
        <ModelMesh
          ref={hingeLockRightRef}
          mesh={nodes.Hinge_Lock_right}
          material={materials.Hinge_Latch}
          position={CLOSED_STATIC_PART_POSES.hingeLockRight.position}
          rotation={CLOSED_STATIC_PART_POSES.hingeLockRight.rotation}
          scale={CLOSED_STATIC_PART_POSES.hingeLockRight.scale}
        />
        <ModelMesh mesh={nodes.Handle_connection_left} material={materials.Hinge_Latch} position={lidRelPos.handleConnectionLeft} />
        <ModelMesh mesh={nodes.Handle_connection_Right} material={materials.Hinge_Latch} position={lidRelPos.handleConnectionRight} />
        <ModelMesh mesh={nodes.Handle_Hinge_left} material={materials.Hinge_Latch} position={lidRelPos.handleHingeLeft} />
        <ModelMesh mesh={nodes.Handle_Hinge_right} material={materials.Hinge_Latch} position={lidRelPos.handleHingeRight} />
        <ModelMesh mesh={nodes.Handle_Grip} material={materials.Base_Lid} position={lidRelPos.handleGrip} />
        <group ref={waterSetGroupRef} position={lidRelPos.plasticGlass}>
          <ModelMesh
            mesh={nodes.PlasticGlass}
            material={materials.PlasticGlass}
            position={[0, 0, 0]}
            onClick={(event) => handleSupplyTarget(event, 'watercolor', 'Watercolor set')}
          />
          <ModelMesh
            mesh={nodes.WaterColor}
            material={materials.TopTrayItems}
            position={WATER_SET_CHILD_OFFSET}
            onClick={(event) => handleSupplyTarget(event, 'watercolor', 'Watercolor set')}
          />
        </group>
        <ModelMesh
          ref={paintBrushRef}
          mesh={nodes.PaintBrush}
          material={materials.TopTrayItems}
          position={lidRelPos.paintBrush}
          onClick={(event) => handleSupplyTarget(event, 'paintBrush', 'Paint brush')}
        />
        <ModelMesh
          ref={coloredPencilsRef}
          mesh={nodes.colored_pencils}
          material={materials.TopTrayItems}
          position={lidRelPos.coloredPencils}
          onClick={(event) => handleSupplyTarget(event, 'coloredPencils', 'Colored pencils')}
        />
        <ModelMesh
          ref={sharpenerRef}
          mesh={nodes.Sharpener}
          material={materials.TopTrayItems}
          position={lidRelPos.sharpener}
          onClick={(event) => handleSupplyTarget(event, 'sharpener', 'Sharpener')}
        />
        <ModelMesh
          ref={rulerRef}
          mesh={nodes.Ruler}
          material={nodes.Ruler.material}
          position={lidRelPos.ruler}
          onClick={(event) => handleSupplyTarget(event, 'ruler', 'Ruler')}
        />
      </group>
    </group>
  );
}

useGLTF.preload('/model/ASSET.glb');
