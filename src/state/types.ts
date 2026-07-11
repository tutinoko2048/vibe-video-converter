export type OutputFormat = 'mp4' | 'webm' | 'mov' | 'mkv';
export type Resolution = 'original' | '1080p' | '720p' | '480p';
export type BitrateLevel = 'auto' | 'high' | 'medium' | 'low';
export type PresetId = 'lightweight' | 'compress' | 'format-only' | 'custom';

export interface ConversionConfig {
  preset: PresetId;
  outputFormat: OutputFormat;
  resolution: Resolution;
  bitrate: BitrateLevel;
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
