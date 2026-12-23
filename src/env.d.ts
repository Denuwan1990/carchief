interface ImportMetaEnv {
  /** Where the application gets its data. Set by vite.config.ts, which refuses any other value. */
  readonly VITE_DATA_SOURCE: 'local' | 'http';
}
