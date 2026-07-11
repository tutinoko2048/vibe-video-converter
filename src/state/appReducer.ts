import type { AppState, AppAction } from './types';

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SELECT_FILE':
      return { status: 'loading', file: action.file };

    case 'FILE_LOADED':
      if (state.status !== 'loading') return state;
      return { status: 'configuring', file: state.file, meta: action.meta };

    case 'START_CONVERTING':
      if (state.status !== 'configuring') return state;
      return {
        status: 'converting',
        file: state.file,
        meta: state.meta,
        config: action.config,
        progress: 0,
        inputTime: null,
      };

    case 'UPDATE_PROGRESS':
      if (state.status !== 'converting') return state;
      return { ...state, progress: action.progress, inputTime: action.inputTime };

    case 'CONVERSION_DONE':
      if (state.status !== 'converting') return state;
      return {
        status: 'done',
        file: state.file,
        meta: state.meta,
        config: state.config,
        result: action.result,
      };

    case 'ERROR':
      return {
        status: 'error',
        message: action.message,
        previousStatus: state.status,
      };

    case 'BACK_TO_CONFIGURING':
      if (state.status !== 'done') return state;
      return { status: 'configuring', file: state.file, meta: state.meta, initialConfig: state.config };

    case 'RESET':
      return { status: 'idle' };

    default:
      return state;
  }
}
