import { useReducer, useCallback } from 'react';
import { appReducer } from './state/appReducer';
import { extractFileMeta } from './lib/formatMeta';
import { runConversion, cancelConversion, friendlyErrorMessage } from './lib/conversion';
import { UploadScreen } from './components/UploadScreen';
import { ConfigScreen } from './components/ConfigScreen';
import { ConvertingScreen } from './components/ConvertingScreen';
import { DoneScreen } from './components/DoneScreen';
import { ErrorBanner } from './components/ErrorBanner';
import type { ConversionConfig } from './state/types';

const initialState = { status: 'idle' } as const;

function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const handleFileSelect = useCallback(async (file: File) => {
    dispatch({ type: 'SELECT_FILE', file });
    try {
      const meta = await extractFileMeta(file);
      dispatch({ type: 'FILE_LOADED', meta });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'ファイルを読み込めませんでした。壊れたファイルでないかご確認ください';
      dispatch({ type: 'ERROR', message: msg });
    }
  }, []);

  const handleStartConverting = useCallback(
    async (config: ConversionConfig) => {
      if (state.status !== 'configuring') return;
      const { file, meta } = state;
      dispatch({ type: 'START_CONVERTING', config });

      try {
        const result = await runConversion(file, config, (progress, inputTime) => {
          dispatch({ type: 'UPDATE_PROGRESS', progress, inputTime });
        });
        dispatch({ type: 'CONVERSION_DONE', result });
      } catch (err) {
        const msg = friendlyErrorMessage(err);
        if (msg === 'canceled') {
          dispatch({ type: 'RESET' });
        } else {
          dispatch({ type: 'ERROR', message: msg });
        }
      }

      // Keep meta in scope for closure (accessed via state snapshot at dispatch time)
      void meta;
    },
    [state],
  );

  const handleCancel = useCallback(async () => {
    await cancelConversion();
    // The execute() rejection with ConversionCanceledError will dispatch RESET via handleStartConverting
  }, []);

  const handleReconfigure = useCallback(() => {
    dispatch({ type: 'BACK_TO_CONFIGURING' });
  }, []);

  const handleReset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  switch (state.status) {
    case 'idle':
    case 'loading':
      return <UploadScreen onFileSelect={handleFileSelect} />;

    case 'configuring':
      return (
        <ConfigScreen
          file={state.file}
          meta={state.meta}
          initialConfig={state.initialConfig}
          onStart={handleStartConverting}
          onReset={handleReset}
        />
      );

    case 'converting':
      return (
        <ConvertingScreen
          progress={state.progress}
          inputTime={state.inputTime}
          duration={state.meta.duration}
          onCancel={handleCancel}
        />
      );

    case 'done':
      return (
        <DoneScreen
          file={state.file}
          meta={state.meta}
          config={state.config}
          result={state.result}
          onReconfigure={handleReconfigure}
          onReset={handleReset}
        />
      );

    case 'error':
      return <ErrorBanner message={state.message} onReset={handleReset} />;
  }
}

export default App;
