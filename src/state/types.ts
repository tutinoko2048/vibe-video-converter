export type OutputFormat = 'mp4' | 'webm' | 'mov' | 'mkv' | 'mp3' | 'wav';
export type Resolution = 'original' | '4k' | '1080p' | '720p' | '480p' | '360p';
export type BitrateLevel = 'auto' | 'very-high' | 'high' | 'medium' | 'low' | 'very-low';
export type FrameRate = 'original' | '24' | '30' | '60';
export type PresetId = 'lightweight' | 'compress' | 'format-only' | 'custom';

export const VIDEO_FORMATS: OutputFormat[] = ['mp4', 'webm', 'mov', 'mkv'];
export const AUDIO_ONLY_FORMATS: OutputFormat[] = ['mp3', 'wav'];

export function isAudioOnlyFormat(format: OutputFormat): boolean {
  return AUDIO_ONLY_FORMATS.includes(format);
}

export interface ConversionConfig {
  preset: PresetId;
  outputFormat: OutputFormat;
  resolution: Resolution;
  bitrate: BitrateLevel;
  frameRate: FrameRate;
  includeAudio: boolean;
}

export interface FileMeta {
  fileName: string;
  fileSize: number;
  duration: number | null;
  width: number | null;
  height: number | null;
  videoCodec: string | null;
  audioCodec: string | null;
  containerFormat: string | null;
}

export interface ConversionResult {
  blob: Blob;
  downloadUrl: string;
  fileSize: number;
}

export type AppState =
  | { status: 'idle' }
  | { status: 'loading'; file: File }
  | { status: 'configuring'; file: File; meta: FileMeta; initialConfig?: ConversionConfig }
  | {
      status: 'converting';
      file: File;
      meta: FileMeta;
      config: ConversionConfig;
      progress: number;
      inputTime: number | null;
    }
  | {
      status: 'done';
      file: File;
      meta: FileMeta;
      config: ConversionConfig;
      result: ConversionResult;
    }
  | { status: 'error'; message: string; previousStatus: AppState['status'] };

export type AppAction =
  | { type: 'SELECT_FILE'; file: File }
  | { type: 'FILE_LOADED'; meta: FileMeta }
  | { type: 'START_CONVERTING'; config: ConversionConfig }
  | { type: 'UPDATE_PROGRESS'; progress: number; inputTime: number | null }
  | { type: 'CONVERSION_DONE'; result: ConversionResult }
  | { type: 'ERROR'; message: string }
  | { type: 'RESET' }
  | { type: 'BACK_TO_CONFIGURING' };
