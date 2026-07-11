import { useRef, useState, useCallback } from 'react';
import { isWebCodecsSupported } from '../lib/browserSupport';

interface UploadScreenProps {
  onFileSelect: (file: File) => void;
}

const ACCEPTED_VIDEO_EXTS = ['.mp4', '.mov', '.webm', '.mkv'];
const ACCEPTED_AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a'];
const ACCEPTED_EXTENSIONS = [...ACCEPTED_VIDEO_EXTS, ...ACCEPTED_AUDIO_EXTS];

const ACCEPTED_MIME_TYPES = [
  'video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska',
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/flac', 'audio/aac', 'audio/mp4',
];

function isValidFile(file: File): boolean {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  return ACCEPTED_MIME_TYPES.includes(file.type) || ACCEPTED_EXTENSIONS.includes(ext);
}

export function UploadScreen({ onFileSelect }: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const webCodecsSupported = isWebCodecsSupported();

  const handleFile = useCallback(
    (file: File) => {
      if (!isValidFile(file)) {
        setError('非対応のファイル形式です。mp4 / mov / webm / mkv / mp3 / wav などをお試しください');
        return;
      }
      setError(null);
      onFileSelect(file);
    },
    [onFileSelect],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="text-5xl mb-4">🎬</div>
          <h1 className="text-4xl font-bold text-white mb-2">動画変換ツール</h1>
          <p className="text-gray-400 text-lg">ブラウザだけで完結する、プライバシー重視の動画変換</p>
        </div>

        {/* Privacy badge */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="flex items-center gap-2 bg-emerald-950 border border-emerald-800 text-emerald-400 text-sm px-4 py-2 rounded-full">
            <span>🔒</span>
            <span>ファイルはサーバーに送信されません。すべてこの端末内で処理されます</span>
          </div>
        </div>

        {/* WebCodecs warning */}
        {!webCodecsSupported && (
          <div className="mb-6 bg-amber-950 border border-amber-700 text-amber-300 rounded-xl p-4 flex items-start gap-3">
            <span className="text-xl flex-shrink-0">⚠️</span>
            <div>
              <p className="font-semibold">ブラウザ非対応の可能性があります</p>
              <p className="text-sm mt-1 text-amber-400">
                お使いのブラウザはWebCodecsに対応していないため、変換に失敗する場合があります。
                最新のChrome・Edgeをお試しください。
              </p>
            </div>
          </div>
        )}

        {/* Drop zone */}
        <div
          className={`
            relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
            transition-all duration-200
            ${isDragging
              ? 'border-violet-500 bg-violet-950/50 scale-[1.01]'
              : 'border-gray-700 bg-gray-900 hover:border-violet-600 hover:bg-gray-800/50'
            }
          `}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            className="hidden"
            onChange={handleInputChange}
          />

          <div className={`text-6xl mb-4 transition-transform ${isDragging ? 'scale-110' : ''}`}>
            {isDragging ? '📂' : '📁'}
          </div>
          <p className="text-xl font-semibold text-white mb-2">
            {isDragging ? 'ここにドロップ' : 'ファイルをドロップ、またはクリックして選択'}
          </p>
          <p className="text-gray-500 text-sm">
            動画:{' '}
            <span className="text-gray-400 font-mono">mp4 / mov / webm / mkv</span>
          </p>
          <p className="text-gray-500 text-sm mt-1">
            音声:{' '}
            <span className="text-gray-400 font-mono">mp3 / wav / ogg / flac / aac</span>
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-4 bg-red-950 border border-red-800 text-red-400 rounded-xl p-4 flex items-center gap-2">
            <span>❌</span>
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Features */}
        <div className="mt-10 grid grid-cols-3 gap-4 text-center">
          {[
            { icon: '⚡', label: 'ブラウザ完結', desc: 'WebCodecs APIを使用' },
            { icon: '🔒', label: 'プライバシー保護', desc: 'データは端末外に出ない' },
            { icon: '🎛️', label: '柔軟な設定', desc: '動画・音声の変換に対応' },
          ].map((f) => (
            <div key={f.label} className="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <div className="text-2xl mb-2">{f.icon}</div>
              <div className="text-white text-sm font-semibold">{f.label}</div>
              <div className="text-gray-500 text-xs mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
