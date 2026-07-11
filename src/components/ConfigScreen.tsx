import { useState } from 'react';
import type { FileMeta, ConversionConfig, OutputFormat, Resolution, BitrateLevel, PresetId } from '../state/types';
import { PRESETS, getDefaultConfig, guessTargetFormat, getSourceFormat } from '../lib/presets';
import { formatDuration, formatBytes } from '../lib/formatMeta';

interface ConfigScreenProps {
  file: File;
  meta: FileMeta;
  initialConfig?: ConversionConfig;
  onStart: (config: ConversionConfig) => void;
  onReset: () => void;
}

const OUTPUT_FORMATS: { value: OutputFormat; label: string }[] = [
  { value: 'mp4', label: 'MP4' },
  { value: 'webm', label: 'WebM' },
  { value: 'mov', label: 'MOV' },
  { value: 'mkv', label: 'MKV' },
];

const RESOLUTIONS: { value: Resolution; label: string }[] = [
  { value: 'original', label: '元のまま' },
  { value: '1080p', label: '1080p' },
  { value: '720p', label: '720p' },
  { value: '480p', label: '480p' },
];

const BITRATE_LEVELS: { value: BitrateLevel; label: string; desc: string }[] = [
  { value: 'auto', label: '自動', desc: 'コーデックに任せる' },
  { value: 'high', label: '高品質', desc: '大きいファイルサイズ' },
  { value: 'medium', label: '中品質', desc: 'バランス重視' },
  { value: 'low', label: '低品質', desc: '最小ファイルサイズ' },
];

function estimateSize(meta: FileMeta, config: ConversionConfig): string | null {
  if (config.bitrate === 'auto' || !meta.duration) return null;
  const bitrateMap: Record<string, number> = {
    high: 8_000_000,
    medium: 2_000_000,
    low: 500_000,
  };
  const bps = bitrateMap[config.bitrate];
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

  const isCustom = selectedPreset === 'custom';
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
            <div className="px-5 pb-5 border-t border-gray-800 pt-4 space-y-5">
              {/* Output format */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">出力形式</label>
                <div className="flex gap-2 flex-wrap">
                  {OUTPUT_FORMATS.map((f) => (
                    <button
                      key={f.value}
                      disabled={!isCustom}
                      onClick={() => updateConfig({ outputFormat: f.value })}
                      className={`
                        px-4 py-2 rounded-lg text-sm font-mono transition-all
                        ${config.outputFormat === f.value
                          ? 'bg-violet-600 text-white'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }
                        ${!isCustom ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resolution */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">解像度</label>
                <div className="flex gap-2 flex-wrap">
                  {RESOLUTIONS.map((r) => (
                    <button
                      key={r.value}
                      disabled={!isCustom}
                      onClick={() => updateConfig({ resolution: r.value })}
                      className={`
                        px-4 py-2 rounded-lg text-sm transition-all
                        ${config.resolution === r.value
                          ? 'bg-violet-600 text-white'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }
                        ${!isCustom ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bitrate */}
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

              {/* Audio */}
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
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6 text-sm">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-gray-400">
            <span>
              出力形式: <span className="text-white font-mono">{config.outputFormat.toUpperCase()}</span>
            </span>
            <span>
              解像度: <span className="text-white">{RESOLUTIONS.find((r) => r.value === config.resolution)?.label}</span>
            </span>
            <span>
              品質: <span className="text-white">{BITRATE_LEVELS.find((b) => b.value === config.bitrate)?.label}</span>
            </span>
            <span>
              音声: <span className="text-white">{config.includeAudio ? 'あり' : 'なし'}</span>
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
