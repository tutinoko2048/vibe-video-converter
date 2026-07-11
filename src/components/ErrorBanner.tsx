interface ErrorBannerProps {
  message: string;
  onReset: () => void;
}

export function ErrorBanner({ message, onReset }: ErrorBannerProps) {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-red-950 border border-red-800 rounded-2xl p-8 text-center">
          <div className="text-5xl mb-4">❌</div>
          <h2 className="text-xl font-bold text-white mb-3">エラーが発生しました</h2>
          <p className="text-red-300 text-sm mb-6 leading-relaxed">{message}</p>
          <button
            onClick={onReset}
            className="bg-red-700 hover:bg-red-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            最初からやり直す
          </button>
        </div>
      </div>
    </div>
  );
}
