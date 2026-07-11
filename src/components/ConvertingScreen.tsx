interface ConvertingScreenProps {
  progress: number;
  inputTime: number | null;
  duration: number | null;
  onCancel: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function ConvertingScreen({ progress, inputTime, duration, onCancel }: ConvertingScreenProps) {
  const pct = Math.round(progress * 100);

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        {/* Spinner / animation */}
        <div className="text-6xl mb-6 animate-bounce">⚙️</div>

        <h1 className="text-2xl font-bold text-white mb-2">動画を変換中...</h1>
        <p className="text-gray-500 text-sm mb-8">
          処理中はこのタブを閉じないでください
        </p>

        {/* Progress bar */}
        <div className="relative bg-gray-800 rounded-full h-4 mb-3 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-violet-600 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute inset-y-0 rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Progress numbers */}
        <div className="flex items-center justify-between text-sm mb-8 px-1">
          <span className="text-violet-400 font-bold text-lg">{pct}%</span>
          {inputTime !== null && (
            <span className="text-gray-500">
              処理済み:{' '}
              <span className="text-gray-300 font-mono">
                {formatTime(inputTime)}
                {duration !== null && (
                  <span className="text-gray-600"> / {formatTime(duration)}</span>
                )}
              </span>
            </span>
          )}
        </div>

        {/* Cancel */}
        <button
          onClick={onCancel}
          className="text-gray-500 hover:text-gray-300 text-sm border border-gray-700 hover:border-gray-500 px-6 py-2 rounded-lg transition-colors"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
