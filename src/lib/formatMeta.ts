import { Input, BlobSource, ALL_FORMATS } from 'mediabunny';
import type { FileMeta } from '../state/types';

export async function extractFileMeta(file: File): Promise<FileMeta> {
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  try {
    const canRead = await input.canRead();
    if (!canRead) {
      throw new Error('ファイルを読み込めませんでした');
    }

    const [videoTrack, audioTrack, format] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
      input.getFormat(),
    ]);

    let width: number | null = null;
    let height: number | null = null;
    let videoCodec: string | null = null;

    if (videoTrack) {
      [width, height, videoCodec] = await Promise.all([
        videoTrack.getDisplayWidth(),
        videoTrack.getDisplayHeight(),
        videoTrack.getCodec(),
      ]);
    }

    let audioCodec: string | null = null;
    if (audioTrack) {
      audioCodec = await audioTrack.getCodec();
    }

    // Duration from metadata (fast path)
    const tracks = await input.getTracks();
    let duration: number | null = null;
    if (tracks.length > 0) {
      duration = await input.getDurationFromMetadata(tracks);
    }

    // Container format name
    const containerFormat = format ? format.constructor.name.replace('InputFormat', '') : null;

    return {
      fileName: file.name,
      fileSize: file.size,
      duration,
      width,
      height,
      videoCodec,
      audioCodec,
      containerFormat,
    };
  } finally {
    input.dispose();
  }
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '不明';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
