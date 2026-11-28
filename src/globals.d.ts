declare global {
  interface ImportMeta {
    glob<T = unknown>(pattern: string, options?: { eager?: boolean; import?: string }): Record<string, T>;
  }
  const __APP_VERSION__: string;
  const __BUILD_DATE__: string;
  interface Window {
    __G: unknown;
    webkitAudioContext: typeof AudioContext;
  }
}
export {};
