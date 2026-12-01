/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_GOOGLE_MAP_ID?: string;
  /** The API's address, e.g. http://localhost:8080. Unset = the localStorage demo. See src/api/config.ts. */
  readonly VITE_API_URL?: string;
  /** The API's {stage} route prefix, dev or prod (default prod). Must match the API's app.stage. */
  readonly VITE_API_STAGE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
