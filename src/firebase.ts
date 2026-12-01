import { getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const usingEmulators =
  import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true'

const envConfigComplete = Object.values(firebaseConfig).every(
  (value) => typeof value === 'string' && value.trim().length > 0,
)

export const firebaseConfigured = envConfigComplete || usingEmulators

// Si faltan variables, usamos valores de demostración para que la app pueda
// renderizar y mostrar un aviso claro en vez de romperse al arrancar.
const config = envConfigComplete
  ? firebaseConfig
  : {
      apiKey: 'demo-api-key',
      authDomain: 'demo-vuebank.firebaseapp.com',
      projectId: 'demo-vuebank',
      storageBucket: 'demo-vuebank.appspot.com',
      messagingSenderId: '000000000000',
      appId: '1:000000000000:web:demo',
    }

export const app = getApps()[0] ?? initializeApp(config)
export const auth = getAuth(app)
export const db = getFirestore(app)

if (usingEmulators) {
  // Solo para desarrollo local: firebase emulators:start --only auth,firestore
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
