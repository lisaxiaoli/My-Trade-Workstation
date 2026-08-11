/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_UPLOAD_MAX_SIZE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
