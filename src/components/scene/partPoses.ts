import gsap from 'gsap';
import type { Object3D } from 'three';

export type PartTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
};

export type StaticPartId =
  | 'bottomHingeLeft'
  | 'bottomHingeRight'
  | 'hingeLockLeft'
  | 'hingeLockRight';

const IDENTITY_SCALE: [number, number, number] = [1, 1, 1];

/** Tuned poses used while the box is closed. */
export const CLOSED_STATIC_PART_POSES: Record<StaticPartId, PartTransform> = {
  bottomHingeLeft: {
    position: [-0.1361, 0.0211, -0.113],
    rotation: [1.570796, 0, -0.028142],
    scale: IDENTITY_SCALE,
  },
  bottomHingeRight: {
    position: [0.1361, 0.0211, -0.113],
    rotation: [1.570796, 0, 0.028142],
    scale: IDENTITY_SCALE,
  },
  hingeLockLeft: {
    position: [-0.1373, 0.2277, -0.001],
    rotation: [3.237586, 0, 3.141593],
    scale: IDENTITY_SCALE,
  },
  hingeLockRight: {
    position: [0.1373, 0.2277, -0.001],
    rotation: [3.237586, 0, 3.141593],
    scale: IDENTITY_SCALE,
  },
};

type OpenPoseInput = {
  bottomHingeLeft: [number, number, number];
  bottomHingeRight: [number, number, number];
  hingeLockLeft: [number, number, number];
  hingeLockRight: [number, number, number];
};

/** Natural model poses while the box is open. */
export const getOpenStaticPartPoses = ({
  bottomHingeLeft,
  bottomHingeRight,
  hingeLockLeft,
  hingeLockRight,
}: OpenPoseInput): Record<StaticPartId, PartTransform> => ({
  bottomHingeLeft: {
    position: bottomHingeLeft,
    rotation: [0, 0, 0],
    scale: IDENTITY_SCALE,
  },
  bottomHingeRight: {
    position: bottomHingeRight,
    rotation: [0, 0, 0],
    scale: IDENTITY_SCALE,
  },
  hingeLockLeft: {
    position: hingeLockLeft,
    rotation: [0, 0, 0],
    scale: IDENTITY_SCALE,
  },
  hingeLockRight: {
    position: hingeLockRight,
    rotation: [0, 0, 0],
    scale: IDENTITY_SCALE,
  },
});

export const applyPartTransform = (object: Object3D, transform: PartTransform) => {
  object.position.set(...transform.position);
  object.rotation.set(...transform.rotation);
  object.scale.set(...transform.scale);
};

export const applyStaticPartPoses = (
  parts: Record<StaticPartId, Object3D>,
  poses: Record<StaticPartId, PartTransform>,
) => {
  (Object.keys(poses) as StaticPartId[]).forEach((id) => {
    applyPartTransform(parts[id], poses[id]);
  });
};

export const tweenStaticPartPoses = (
  timeline: ReturnType<typeof gsap.timeline>,
  parts: Record<StaticPartId, Object3D>,
  poses: Record<StaticPartId, PartTransform>,
  at: string | number,
  duration = 0.72,
) => {
  (Object.keys(poses) as StaticPartId[]).forEach((id) => {
    const object = parts[id];
    const transform = poses[id];

    timeline.to(object.position, {
      x: transform.position[0],
      y: transform.position[1],
      z: transform.position[2],
      duration,
      ease: 'power3.inOut',
    }, at);

    timeline.to(object.rotation, {
      x: transform.rotation[0],
      y: transform.rotation[1],
      z: transform.rotation[2],
      duration,
      ease: 'power3.inOut',
    }, at);

    timeline.to(object.scale, {
      x: transform.scale[0],
      y: transform.scale[1],
      z: transform.scale[2],
      duration,
      ease: 'power3.inOut',
    }, at);
  });
};
