/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string
  readonly VITE_FIREBASE_AUTH_DOMAIN: string
  readonly VITE_FIREBASE_PROJECT_ID: string
  readonly VITE_FIREBASE_STORAGE_BUCKET: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string
  readonly VITE_FIREBASE_APP_ID: string
  readonly VITE_EXCHANGE_API_URL?: string
  readonly VITE_IDLE_WARN_MS?: string
  readonly VITE_IDLE_LOGOUT_MS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
