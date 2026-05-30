export type BackgroundPresetId = 'studio' | 'classroom' | 'gallery' | 'paper';

export type BackgroundPreset = {
  base: string;
  glow: string;
};

export const BACKGROUND_PRESETS: Record<BackgroundPresetId, BackgroundPreset> = {
  studio: {
    base: '#080c14',
    glow: 'radial-gradient(ellipse at 50% 60%, rgba(25, 118, 210, 0.18) 0%, transparent 70%)',
  },
  classroom: {
    base: '#18231d',
    glow: 'radial-gradient(ellipse at 48% 55%, rgba(132, 204, 22, 0.17) 0%, transparent 68%)',
  },
  gallery: {
    base: '#14111a',
    glow: 'radial-gradient(ellipse at 50% 58%, rgba(236, 72, 153, 0.14) 0%, transparent 70%)',
  },
  paper: {
    base: '#e8e2d6',
    glow: 'radial-gradient(ellipse at 50% 56%, rgba(59, 130, 246, 0.18) 0%, transparent 72%)',
  },
};

export const BACKGROUND_LABELS: Record<BackgroundPresetId, string> = {
  studio: 'Studio',
  classroom: 'Class',
  gallery: 'Gallery',
  paper: 'Paper',
};
