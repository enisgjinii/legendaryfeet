export type BackgroundPresetId = 'studio' | 'classroom' | 'gallery' | 'paper' | 'sky' | 'charcoal';

export type BackgroundExportGlow = {
  x: number;
  y: number;
  color: string;
  radius: number;
};

export type BackgroundPreset = {
  base: string;
  glow: string;
  exportGlow: BackgroundExportGlow;
};

export type EnvironmentPresetId = 'city' | 'studio' | 'warehouse' | 'dawn';

export const ENVIRONMENT_PRESETS: EnvironmentPresetId[] = ['city', 'studio', 'warehouse', 'dawn'];

export const ENVIRONMENT_LABELS: Record<EnvironmentPresetId, string> = {
  city: 'City',
  studio: 'Studio',
  warehouse: 'Soft',
  dawn: 'Dawn',
};

export const BACKGROUND_PRESETS: Record<BackgroundPresetId, BackgroundPreset> = {
  studio: {
    base: '#080c14',
    glow: 'radial-gradient(ellipse at 50% 60%, rgba(25, 118, 210, 0.18) 0%, transparent 70%)',
    exportGlow: { x: 0.5, y: 0.6, color: 'rgba(25, 118, 210, 0.18)', radius: 0.72 },
  },
  classroom: {
    base: '#18231d',
    glow: 'radial-gradient(ellipse at 48% 55%, rgba(132, 204, 22, 0.17) 0%, transparent 68%)',
    exportGlow: { x: 0.48, y: 0.55, color: 'rgba(132, 204, 22, 0.17)', radius: 0.7 },
  },
  gallery: {
    base: '#14111a',
    glow: 'radial-gradient(ellipse at 50% 58%, rgba(236, 72, 153, 0.14) 0%, transparent 70%)',
    exportGlow: { x: 0.5, y: 0.58, color: 'rgba(236, 72, 153, 0.14)', radius: 0.72 },
  },
  paper: {
    base: '#e8e2d6',
    glow: 'radial-gradient(ellipse at 50% 56%, rgba(59, 130, 246, 0.18) 0%, transparent 72%)',
    exportGlow: { x: 0.5, y: 0.56, color: 'rgba(59, 130, 246, 0.18)', radius: 0.74 },
  },
  sky: {
    base: '#dbeafe',
    glow: 'radial-gradient(ellipse at 50% 40%, rgba(56, 189, 248, 0.35) 0%, transparent 72%)',
    exportGlow: { x: 0.5, y: 0.4, color: 'rgba(56, 189, 248, 0.35)', radius: 0.74 },
  },
  charcoal: {
    base: '#1f2937',
    glow: 'radial-gradient(ellipse at 50% 58%, rgba(148, 163, 184, 0.16) 0%, transparent 70%)',
    exportGlow: { x: 0.5, y: 0.58, color: 'rgba(148, 163, 184, 0.16)', radius: 0.72 },
  },
};

export const BACKGROUND_LABELS: Record<BackgroundPresetId, string> = {
  studio: 'Studio',
  classroom: 'Class',
  gallery: 'Gallery',
  paper: 'Paper',
  sky: 'Sky',
  charcoal: 'Dark',
};
