import type { LidTuning } from './AssetModel';

export const DEFAULT_LID_TUNING: LidTuning = {
  hingePosition: [0.001, 0.018, -0.118],
  closedPosition: [0.001, 0.024, -0.113],
  closedRotation: Math.PI / 2,
  openRotation: 0,
  bottomHingeLeftRotation: [0, 0, 0],
  bottomHingeRightRotation: [0, 0, 0],
  bottomHingeLeftYOffset: 0,
  bottomHingeRightYOffset: 0,
};
