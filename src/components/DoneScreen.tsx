import type { FileMeta, ConversionConfig, ConversionResult } from '../state/types';
import { isAudioOnlyFormat } from '../state/types';
import { formatBytes } from '../lib/formatMeta';
import { buildDownloadFileName } from '../lib/conversion';

interface DoneScreenProps {
  file: File;
  meta: FileMeta;
  config: ConversionConfig;
  result: ConversionResult;
  onReconfigure: () => void;
  onReset: () => void;
}

export function DoneScreen({ file, meta, config, result, onReconfigure, onReset }: DoneScreenProps) {
  const originalSize = meta.fileSize;
  const resultSize = result.fileSize;
  const reductionPct = Math.round((1 - resultSize / originalSize) * 100);
  const isLarger = resultSize > originalSize;
  const audioOnly = isAudioOnlyFormat(config.outputFormat);

  const downloadName = buildDownloadFileName(file.name, config.outputFormat);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-start p-4 pt-8">
      <div className="w-full max-w-2xl">
        {/* Success header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">✅</div>
          <h1 className="text-3xl font-bold text-white">変換完了!</h1>
        </div>

        {/* Size warning if larger */}
        {isLarger && (
          <div className="mb-6 bg-amber-950 border border-amber-700 text-amber-300 rounded-xl p-4 flex items-center gap-3">
            <span className="text-xl">⚠️</span>
            <span className="text-sm">変換後のファイルが元より大きくなりました。圧縮の効果はありませんでした。</span>
          </div>
        )}

        {/* Before / After comparison */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">比較</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-gray-800">
                  <th className="text-left pb-2 font-normal">項目</th>
                  <th className="text-right pb-2 font-normal">変換前</th>
                  <th className="text-right pb-2 font-normal">変換後</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                <CompareRow
                  label="ファイルサイズ"
                  before={formatBytes(originalSize)}
                  after={
                    <span className="flex items-center justify-end gap-2">
                      {formatBytes(resultSize)}
                      <ReductionBadge pct={reductionPct} isLarger={isLarger} />
                    </span>
                  }
                />
                {!audioOnly && meta.width && meta.height && (
                  <CompareRow
                    label="解像度"
                    before={`${meta.width}×${meta.height}`}
                    after={config.resolution === 'original' ? `${meta.width}×${meta.height}` : config.resolution}
                  />
                )}
                {!audioOnly && config.frameRate !== 'original' && (
                  <CompareRow
                    label="フレームレート"
                    before="元のまま"
                    after={`${config.frameRate} fps`}
                  />
                )}
                <CompareRow
                  label="形式"
                  before={meta.containerFormat ?? meta.fileName.split('.').pop()?.toUpperCase() ?? '—'}
                  after={config.outputFormat.toUpperCase()}
                />
              </tbody>
            </table>
          </div>
        </div>

        {/* Preview — video or audio */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">プレビュー</h2>
          {audioOnly ? (
            <audio
              src={result.downloadUrl}
              controls
              className="w-full"
            />
          ) : (
            <video
              src={result.downloadUrl}
              controls
              className="w-full rounded-xl bg-black max-h-64"
            />
          )}
        </div>

        {/* Download button */}
        <a
          href={result.downloadUrl}
          download={downloadName}
          className="block w-full text-center bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white font-bold py-4 rounded-xl transition-colors text-lg mb-4"
        >
          ⬇️ ダウンロード ({formatBytes(resultSize)})
        </a>

        {/* Reconfigure */}
        <button
          onClick={onReconfigure}
          className="w-full text-gray-300 hover:text-white border border-gray-600 hover:border-gray-400 py-3 rounded-xl transition-colors text-sm mb-3"
        >
          ⚙️ 設定を変えてもう一度変換する
        </button>

        {/* Reset */}
        <button
          onClick={onReset}
          className="w-full text-gray-500 hover:text-gray-300 py-3 rounded-xl transition-colors text-sm"
        >
          別のファイルを変換する
        </button>
      </div>
    </div>
  );
}

function CompareRow({
  label,
  before,
  after,
}: {
  label: string;
  before: React.ReactNode;
  after: React.ReactNode;
}) {
  return (
    <tr>
      <td className="py-3 text-gray-400">{label}</td>
      <td className="py-3 text-right text-gray-300">{before}</td>
      <td className="py-3 text-right text-white font-medium">{after}</td>
    </tr>
  );
}

function ReductionBadge({ pct, isLarger }: { pct: number; isLarger: boolean }) {
  if (isLarger) {
    return (
      <span className="text-xs font-bold bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded-full">
        +{Math.abs(pct)}%
      </span>
    );
  }
  return (
    <span className="text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full">
      -{pct}%
    </span>
  );
}
