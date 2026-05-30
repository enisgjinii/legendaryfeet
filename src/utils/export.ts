import type { Object3D } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export type ImageExportFormat = 'png' | 'jpeg' | 'webp';
export type VideoExportFormat = 'mp4' | 'webm';
export type ModelExportPose = 'closed' | 'open';

const IMAGE_MIME: Record<ImageExportFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const IMAGE_EXTENSION: Record<ImageExportFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
};

export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const exportCanvasImage = (
  canvas: HTMLCanvasElement,
  format: ImageExportFormat,
): Promise<void> => new Promise((resolve, reject) => {
  const quality = format === 'png' ? undefined : 0.92;

  canvas.toBlob((blob) => {
    if (!blob) {
      reject(new Error(`Could not export ${format.toUpperCase()} image.`));
      return;
    }

    downloadBlob(blob, `painter-pals-${Date.now()}.${IMAGE_EXTENSION[format]}`);
    resolve();
  }, IMAGE_MIME[format], quality);
});

const RECORDING_MIME_CANDIDATES: Array<{ mimeType: string; format: VideoExportFormat }> = [
  { mimeType: 'video/mp4;codecs=h264', format: 'mp4' },
  { mimeType: 'video/mp4', format: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9', format: 'webm' },
  { mimeType: 'video/webm;codecs=vp8', format: 'webm' },
  { mimeType: 'video/webm', format: 'webm' },
];

export const pickRecordingProfile = (): { mimeType: string; format: VideoExportFormat } | null => {
  if (typeof MediaRecorder === 'undefined') return null;

  return RECORDING_MIME_CANDIDATES.find(({ mimeType }) => MediaRecorder.isTypeSupported(mimeType)) ?? null;
};

export const canRecordCanvas = (canvas: HTMLCanvasElement | null) => (
  Boolean(canvas)
  && typeof canvas?.captureStream === 'function'
  && Boolean(pickRecordingProfile())
);

export class CanvasRecorder {
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];

  start(canvas: HTMLCanvasElement, fps = 30) {
    const profile = pickRecordingProfile();
    if (!profile || typeof canvas.captureStream !== 'function') {
      throw new Error('Video recording is not supported in this browser.');
    }

    this.stop();

    this.stream = canvas.captureStream(fps);
    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream, { mimeType: profile.mimeType });

    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    this.recorder.start(1000);
  }

  stop(): Promise<{ blob: Blob; format: VideoExportFormat }> {
    const recorder = this.recorder;
    if (!recorder || recorder.state === 'inactive') {
      return Promise.reject(new Error('No active recording.'));
    }

    return new Promise((resolve, reject) => {
      recorder.onstop = () => {
        const profile = pickRecordingProfile();
        const outputType = recorder.mimeType || profile?.mimeType || 'video/webm';
        const format: VideoExportFormat = outputType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(this.chunks, { type: outputType });

        this.stream?.getTracks().forEach((track) => track.stop());
        this.recorder = null;
        this.stream = null;
        this.chunks = [];

        resolve({ blob, format });
      };

      recorder.onerror = () => {
        reject(new Error('Recording failed.'));
      };

      recorder.stop();
    });
  }

  get isRecording() {
    return this.recorder?.state === 'recording';
  }
}

export const downloadRecording = (blob: Blob, format: VideoExportFormat) => {
  downloadBlob(blob, `painter-pals-${Date.now()}.${format}`);
};

export const exportObjectAsGlb = (object: Object3D, filename: string): Promise<void> => (
  new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();

    exporter.parse(
      object,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error('GLB export failed.'));
          return;
        }

        downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), filename);
        resolve();
      },
      (error) => reject(error instanceof Error ? error : new Error('GLB export failed.')),
      { binary: true },
    );
  })
);
