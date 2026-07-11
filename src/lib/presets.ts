import type { ConversionConfig, PresetId, OutputFormat } from '../state/types';

export interface Preset {
  id: PresetId;
  name: string;
  description: string;
  icon: string;
}

export const PRESETS: Preset[] = [
  {
    id: 'lightweight',
    name: '軽量化（推奨）',
    description: '解像度を維持しつつ、ビットレートを中程度に設定',
    icon: '⚡',
  },
  {
    id: 'compress',
    name: '大幅圧縮',
    description: '解像度を720pに縮小し、低ビットレートで圧縮',
    icon: '🗜️',
  },
  {
    id: 'format-only',
    name: '形式だけ変換',
    description: '解像度・ビットレートはそのまま、コンテナのみ変換',
    icon: '🔄',
  },
  {
    id: 'custom',
    name: 'カスタム',
    description: 'すべての設定を手動で指定',
    icon: '⚙️',
  },
];

export function getDefaultConfig(
  presetId: PresetId,
  originalFormat: OutputFormat,
  targetFormat: OutputFormat,
): ConversionConfig {
  switch (presetId) {
    case 'lightweight':
      return {
        preset: 'lightweight',
        outputFormat: targetFormat,
        resolution: 'original',
        bitrate: 'medium',
        includeAudio: true,
      };
    case 'compress':
      return {
        preset: 'compress',
        outputFormat: targetFormat,
        resolution: '720p',
        bitrate: 'low',
        includeAudio: true,
      };
    case 'format-only':
      return {
        preset: 'format-only',
        outputFormat: targetFormat,
        resolution: 'original',
        bitrate: 'auto',
        includeAudio: true,
      };
    case 'custom':
      return {
        preset: 'custom',
        outputFormat: originalFormat,
        resolution: 'original',
        bitrate: 'medium',
        includeAudio: true,
      };
  }
}

export function guessTargetFormat(fileName: string): OutputFormat {
  const ext = fileName.split('.').pop()?.toLowerCase();
  // Suggest opposite format for common cases
  if (ext === 'mp4' || ext === 'mov') return 'webm';
  if (ext === 'webm') return 'mp4';
  return 'mp4';
}

export function getSourceFormat(fileName: string): OutputFormat {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'webm') return 'webm';
  if (ext === 'mov') return 'mov';
  if (ext === 'mkv') return 'mkv';
  return 'mp4';
}
