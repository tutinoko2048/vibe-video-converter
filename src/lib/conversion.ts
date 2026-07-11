import {
  Input,
  Output,
  Conversion,
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Mp4OutputFormat,
  WebMOutputFormat,
  MovOutputFormat,
  MkvOutputFormat,
  Mp3OutputFormat,
  WavOutputFormat,
  QUALITY_VERY_LOW,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  QUALITY_HIGH,
  QUALITY_VERY_HIGH,
} from 'mediabunny';
import type { ConversionConfig, ConversionResult, OutputFormat } from '../state/types';
import { isAudioOnlyFormat } from '../state/types';

type AnyOutputFormat =
  | Mp4OutputFormat
  | WebMOutputFormat
  | MovOutputFormat
  | MkvOutputFormat
  | Mp3OutputFormat
  | WavOutputFormat;

const formatFactories: Record<OutputFormat, () => AnyOutputFormat> = {
  mp4: () => new Mp4OutputFormat(),
  webm: () => new WebMOutputFormat(),
  mov: () => new MovOutputFormat(),
  mkv: () => new MkvOutputFormat(),
  mp3: () => new Mp3OutputFormat(),
  wav: () => new WavOutputFormat(),
};

const mimeTypes: Record<OutputFormat, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
};

const resolutionHeights: Record<string, number | undefined> = {
  original: undefined,
  '4k': 2160,
  '1080p': 1080,
  '720p': 720,
  '480p': 480,
  '360p': 360,
};

const frameRateValues: Record<string, number | undefined> = {
  original: undefined,
  '24': 24,
  '30': 30,
  '60': 60,
};

const bitrateValues = {
  'very-high': QUALITY_VERY_HIGH,
  high: QUALITY_HIGH,
  medium: QUALITY_MEDIUM,
  low: QUALITY_LOW,
  'very-low': QUALITY_VERY_LOW,
  auto: undefined,
} as const;

export class ConversionInvalidError extends Error {
  readonly discardedReasons: string[];
  constructor(discardedReasons: string[]) {
    super('変換の設定が無効です: ' + discardedReasons.join(', '));
    this.discardedReasons = discardedReasons;
  }
}

let activeConversion: Conversion | null = null;

export async function runConversion(
  file: File,
  config: ConversionConfig,
  onProgress: (progress: number, inputTime: number | null) => void,
): Promise<ConversionResult> {
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  const output = new Output({
    format: formatFactories[config.outputFormat](),
    target: new BufferTarget(),
  });

  const audioOnly = isAudioOnlyFormat(config.outputFormat);
  const targetHeight = resolutionHeights[config.resolution];
  const frameRateValue = frameRateValues[config.frameRate];
  const bitrateValue = bitrateValues[config.bitrate as keyof typeof bitrateValues];

  const videoOptions = audioOnly
    ? { discard: true as const }
    : Object.keys({
        ...(targetHeight !== undefined ? { height: targetHeight } : {}),
        ...(bitrateValue !== undefined ? { bitrate: bitrateValue } : {}),
        ...(frameRateValue !== undefined ? { frameRate: frameRateValue } : {}),
      }).length > 0
    ? {
        ...(targetHeight !== undefined ? { height: targetHeight } : {}),
        ...(bitrateValue !== undefined ? { bitrate: bitrateValue } : {}),
        ...(frameRateValue !== undefined ? { frameRate: frameRateValue } : {}),
      }
    : undefined;

  const audioOptions = !audioOnly && !config.includeAudio
    ? { discard: true as const }
    : bitrateValue !== undefined
    ? { bitrate: bitrateValue }
    : {};

  const conversion = await Conversion.init({
    input,
    output,
    ...(videoOptions ? { video: videoOptions } : {}),
    audio: audioOptions,
  });

  activeConversion = conversion;

  if (!conversion.isValid) {
    const reasons = conversion.discardedTracks.map((dt) => dt.reason);
    activeConversion = null;
    input.dispose();
    throw new ConversionInvalidError(reasons);
  }

  conversion.onProgress = (progress: number, inputTime: number) => {
    onProgress(progress, inputTime ?? null);
  };

  try {
    await conversion.execute();
  } catch (err) {
    activeConversion = null;
    input.dispose();
    throw err;
  }

  activeConversion = null;

  const target = output.target as BufferTarget;
  const buffer = target.buffer;
  if (!buffer) {
    input.dispose();
    throw new Error('変換後のデータが取得できませんでした');
  }

  const blob = new Blob([buffer], { type: mimeTypes[config.outputFormat] });
  const downloadUrl = URL.createObjectURL(blob);

  input.dispose();

  return { blob, downloadUrl, fileSize: blob.size };
}

export async function cancelConversion(): Promise<void> {
  if (activeConversion) {
    await activeConversion.cancel();
    activeConversion = null;
  }
}

export function buildDownloadFileName(originalName: string, outputFormat: OutputFormat): string {
  const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
  return `${nameWithoutExt}_converted.${outputFormat}`;
}

export function friendlyErrorMessage(err: unknown): string {
  if (err instanceof ConversionInvalidError) {
    const reasons = err.discardedReasons;
    if (reasons.includes('undecodable_source_codec')) {
      return 'このファイルのコーデックはお使いのブラウザでデコードできません';
    }
    if (reasons.includes('no_encodable_target_codec')) {
      return '出力形式に対応するコーデックが見つかりません。別の形式をお試しください';
    }
    if (reasons.includes('unknown_source_codec')) {
      return 'このファイルのコーデックは認識できません';
    }
    return 'この形式の変換には対応していません';
  }

  if (err instanceof Error) {
    if (err.name === 'ConversionCanceledError') {
      return 'canceled';
    }
    if (err.message.includes('読み込めません') || err.message.includes('canRead')) {
      return 'ファイルを読み込めませんでした。壊れたファイルでないかご確認ください';
    }
    return err.message || '変換中にエラーが発生しました。もう一度お試しください';
  }

  return '変換中にエラーが発生しました。もう一度お試しください';
}
