export function isWebCodecsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as Record<string, unknown>)['VideoDecoder'] !== 'undefined' &&
    typeof (window as unknown as Record<string, unknown>)['VideoEncoder'] !== 'undefined'
  );
}
