import { useState } from 'react';
import type {
  FileMeta,
  ConversionConfig,
  OutputFormat,
  Resolution,
  BitrateLevel,
  FrameRate,
  PresetId,
} from '../state/types';
import { VIDEO_FORMATS, isAudioOnlyFormat } from '../state/types';
import { PRESETS, getDefaultConfig, guessTargetFormat, getSourceFormat } from '../lib/presets';
import { formatDuration, formatBytes } from '../lib/formatMeta';

interface ConfigScreenProps {
  file: File;
  meta: FileMeta;
  initialConfig?: ConversionConfig;
  onStart: (config: ConversionConfig) => void;
  onReset: () => void;
}

const VIDEO_FORMAT_OPTIONS: { value: OutputFormat; label: string }[] = VIDEO_FORMATS.map((f) => ({
  value: f,
  label: f.toUpperCase(),
}));

const AUDIO_FORMAT_OPTIONS: { value: OutputFormat; label: string; desc: string }[] = [
  { value: 'mp3', label: 'MP3', desc: '汎用圧縮音声' },
  { value: 'wav', label: 'WAV', desc: '非圧縮・高品質' },
];

const RESOLUTIONS: { value: Resolution; label: string }[] = [
  { value: 'original', label: '元のまま' },
  { value: '4k', label: '4K (2160p)' },
  { value: '1080p', label: '1080p' },
  { value: '720p', label: '720p' },
  { value: '480p', label: '480p' },
  { value: '360p', label: '360p' },
];

const FRAME_RATES: { value: FrameRate; label: string }[] = [
  { value: 'original', label: '元のまま' },
  { value: '24', label: '24 fps' },
  { value: '30', label: '30 fps' },
  { value: '60', label: '60 fps' },
];

const BITRATE_LEVELS: { value: BitrateLevel; label: string; desc: string }[] = [
  { value: 'auto', label: '自動', desc: 'コーデックに任せる' },
  { value: 'very-high', label: '最高品質', desc: '最大ファイルサイズ' },
  { value: 'high', label: '高品質', desc: '大きいファイルサイズ' },
  { value: 'medium', label: '中品質', desc: 'バランス重視' },
  { value: 'low', label: '低品質', desc: '小さいファイルサイズ' },
  { value: 'very-low', label: '最低品質', desc: '最小ファイルサイズ' },
];

const VIDEO_BITRATE_MAP: Record<string, number> = {
  'very-high': 20_000_000,
  high: 8_000_000,
  medium: 2_000_000,
  low: 500_000,
  'very-low': 150_000,
};

const AUDIO_BITRATE_MAP: Record<string, number> = {
  'very-high': 320_000,
  high: 256_000,
  medium: 192_000,
  low: 128_000,
  'very-low': 64_000,
};

function estimateSize(meta: FileMeta, config: ConversionConfig): string | null {
  if (config.bitrate === 'auto' || !meta.duration) return null;
  const audioOnly = isAudioOnlyFormat(config.outputFormat);

  if (config.outputFormat === 'wav') {
    // WAV: PCM lossless - roughly 44100 * 2ch * 2 bytes * duration
    const bytes = 44100 * 2 * 2 * meta.duration;
    return formatBytes(bytes);
  }

  const bpsMap = audioOnly ? AUDIO_BITRATE_MAP : VIDEO_BITRATE_MAP;
  const bps = bpsMap[config.bitrate];
  if (!bps) return null;
  const bytes = (bps * meta.duration) / 8;
  return formatBytes(bytes);
}

export function ConfigScreen({ file, meta, initialConfig, onStart, onReset }: ConfigScreenProps) {
  const sourceFormat = getSourceFormat(file.name);
  const targetFormat = guessTargetFormat(file.name);

  const [selectedPreset, setSelectedPreset] = useState<PresetId>(
    initialConfig?.preset ?? 'lightweight',
  );
  const [config, setConfig] = useState<ConversionConfig>(
    initialConfig ?? getDefaultConfig('lightweight', sourceFormat, targetFormat),
  );
  const [showDetails, setShowDetails] = useState(initialConfig?.preset === 'custom');

  const handlePresetChange = (presetId: PresetId) => {
    setSelectedPreset(presetId);
    const newConfig = getDefaultConfig(presetId, sourceFormat, targetFormat);
    setConfig(newConfig);
    if (presetId === 'custom') setShowDetails(true);
  };

  const updateConfig = (partial: Partial<ConversionConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  const handleFormatChange = (fmt: OutputFormat) => {
    updateConfig({ outputFormat: fmt });
  };

  const isCustom = selectedPreset === 'custom';
  const audioOnly = isAudioOnlyFormat(config.outputFormat);
  const estimatedSize = estimateSize(meta, config);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-start p-4 pt-8">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={onReset}
            className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-800"
          >
            ← 戻る
          </button>
          <h1 className="text-2xl font-bold text-white">変換設定</h1>
        </div>

        {/* File info */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">ファイル情報</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <MetaRow label="ファイル名" value={meta.fileName} />
            <MetaRow label="ファイルサイズ" value={formatBytes(meta.fileSize)} />
            {meta.width && meta.height && (
              <MetaRow label="解像度" value={`${meta.width} × ${meta.height}`} />
            )}
            <MetaRow label="長さ" value={formatDuration(meta.duration)} />
            {meta.videoCodec && (
              <MetaRow label="映像コーデック" value={meta.videoCodec.toUpperCase()} />
            )}
            {meta.audioCodec && (
              <MetaRow label="音声コーデック" value={meta.audioCodec.toUpperCase()} />
            )}
            {meta.containerFormat && (
              <MetaRow label="コンテナ" value={meta.containerFormat} />
            )}
          </div>
        </div>

        {/* Presets */}
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">プリセット</h2>
          <div className="grid grid-cols-2 gap-3">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handlePresetChange(preset.id)}
                className={`
                  text-left p-4 rounded-xl border transition-all duration-150
                  ${selectedPreset === preset.id
                    ? 'border-violet-500 bg-violet-950/60 ring-1 ring-violet-500'
                    : 'border-gray-700 bg-gray-900 hover:border-gray-600 hover:bg-gray-800'
                  }
                `}
              >
                <div className="text-xl mb-1">{preset.icon}</div>
                <div className={`font-semibold text-sm ${selectedPreset === preset.id ? 'text-violet-300' : 'text-white'}`}>
                  {preset.name}
                </div>
                <div className="text-xs text-gray-500 mt-1">{preset.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Details accordion */}
        <div className="mb-6 bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-5 py-4 text-left"
            onClick={() => setShowDetails(!showDetails)}
          >
            <span className="text-sm font-semibold text-gray-300">詳細設定</span>
            <span className="text-gray-500 text-sm">{showDetails ? '▲ 閉じる' : '▼ 開く'}</span>
          </button>

          {showDetails && (
            <div className="px-5 pb-5 border-t border-gray-800 pt-5 space-y-6">

              {/* Output format - video group */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                  出力形式 — 動画
                </label>
                <div className="flex gap-2 flex-wrap">
                  {VIDEO_FORMAT_OPTIONS.map((f) => (
                    <FormatButton
                      key={f.value}
                      label={f.label}
                      selected={config.outputFormat === f.value}
                      disabled={!isCustom}
                      onClick={() => handleFormatChange(f.value)}
                    />
                  ))}
                </div>
              </div>

              {/* Output format - audio only group */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                  出力形式 — 音声のみ抽出
                </label>
                <div className="flex gap-3 flex-wrap">
                  {AUDIO_FORMAT_OPTIONS.map((f) => (
                    <button
                      key={f.value}
                      disabled={!isCustom}
                      onClick={() => handleFormatChange(f.value)}
                      className={`
                        text-left px-4 py-2 rounded-lg text-sm transition-all border
                        ${config.outputFormat === f.value
                          ? 'bg-violet-600 border-violet-500 text-white'
                          : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700 hover:border-gray-600'
                        }
                        ${!isCustom ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      <span className="font-mono font-semibold">{f.label}</span>
                      <span className={`ml-2 text-xs ${config.outputFormat === f.value ? 'text-violet-200' : 'text-gray-500'}`}>
                        {f.desc}
                      </span>
                    </button>
                  ))}
                </div>
                {audioOnly && (
                  <p className="text-xs text-amber-400 mt-2">
                    🎵 映像トラックは自動的に除去されます
                  </p>
                )}
              </div>

              {/* Resolution — video only */}
              {!audioOnly && (
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">解像度</label>
                  <div className="flex gap-2 flex-wrap">
                    {RESOLUTIONS.map((r) => (
                      <OptionButton
                        key={r.value}
                        label={r.label}
                        selected={config.resolution === r.value}
                        disabled={!isCustom}
                        onClick={() => updateConfig({ resolution: r.value })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Frame rate — video only */}
              {!audioOnly && (
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">フレームレート</label>
                  <div className="flex gap-2 flex-wrap">
                    {FRAME_RATES.map((r) => (
                      <OptionButton
                        key={r.value}
                        label={r.label}
                        selected={config.frameRate === r.value}
                        disabled={!isCustom}
                        onClick={() => updateConfig({ frameRate: r.value })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Bitrate / Quality */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">品質</label>
                <div className="grid grid-cols-2 gap-2">
                  {BITRATE_LEVELS.map((b) => (
                    <button
                      key={b.value}
                      disabled={!isCustom}
                      onClick={() => updateConfig({ bitrate: b.value })}
                      className={`
                        text-left px-4 py-2 rounded-lg text-sm transition-all
                        ${config.bitrate === b.value
                          ? 'bg-violet-600 text-white'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }
                        ${!isCustom ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      <div className="font-semibold">{b.label}</div>
                      <div className={`text-xs ${config.bitrate === b.value ? 'text-violet-200' : 'text-gray-500'}`}>
                        {b.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Audio — only shown for video output */}
              {!audioOnly && (
                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.includeAudio}
                      disabled={!isCustom}
                      onChange={(e) => updateConfig({ includeAudio: e.target.checked })}
                      className="w-4 h-4 accent-violet-500"
                    />
                    <span className={`text-sm ${!isCustom ? 'text-gray-500' : 'text-gray-300'}`}>
                      音声を含める
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6 text-sm">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-gray-400">
            <span>
              出力: <span className="text-white font-mono">{config.outputFormat.toUpperCase()}</span>
              {audioOnly && <span className="ml-1 text-amber-400 text-xs">（音声のみ）</span>}
            </span>
            {!audioOnly && (
              <>
                <span>
                  解像度: <span className="text-white">{RESOLUTIONS.find((r) => r.value === config.resolution)?.label}</span>
                </span>
                <span>
                  FPS: <span className="text-white">{FRAME_RATES.find((r) => r.value === config.frameRate)?.label}</span>
                </span>
                <span>
                  音声: <span className="text-white">{config.includeAudio ? 'あり' : 'なし'}</span>
                </span>
              </>
            )}
            <span>
              品質: <span className="text-white">{BITRATE_LEVELS.find((b) => b.value === config.bitrate)?.label}</span>
            </span>
          </div>
          {estimatedSize && (
            <div className="mt-2 text-gray-500">
              変換後の推定サイズ: <span className="text-gray-300">{estimatedSize}</span>
            </div>
          )}
        </div>

        {/* Start button */}
        <button
          onClick={() => onStart(config)}
          className="w-full bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white font-bold py-4 rounded-xl transition-colors text-lg"
        >
          変換開始 →
        </button>
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className="text-gray-200 font-medium truncate" title={value}>{value}</div>
    </div>
  );
}

function FormatButton({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`
        px-4 py-2 rounded-lg text-sm font-mono transition-all
        ${selected ? 'bg-violet-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {label}
    </button>
  );
}

function OptionButton({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`
        px-4 py-2 rounded-lg text-sm transition-all
        ${selected ? 'bg-violet-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {label}
    </button>
  );
}
