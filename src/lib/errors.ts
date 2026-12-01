import { ApiError } from './api-error'
import { toast } from './toasts'

interface ErrorLike {
  code?: string
  message?: string
}

const AUTH_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/invalid-email': 'El correo no tiene un formato válido.',
  'auth/user-not-found': 'No existe una cuenta con ese correo.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ese correo ya está registrado.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu red e inténtalo otra vez.',
  'auth/configuration-not-found': 'Revisa la configuración de Firebase y activa Email/Password.',
  'auth/invalid-api-key': 'La API key de Firebase no es válida. Revisa tu archivo .env.',
  'auth/operation-not-allowed': 'El registro con correo y contraseña no está habilitado.',
}

export function mensajeError(error: unknown): string {
  if (error instanceof ApiError) return error.message

  const candidate = error as ErrorLike | null
  const code = candidate?.code

  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code]

  if (code === 'permission-denied') {
    return 'No tienes permisos para realizar esta operación.'
  }
  if (code === 'unavailable') {
    return 'No pudimos conectar con la base de datos. Revisa tu conexión.'
  }
  if (code === 'failed-precondition') {
    return 'La consulta necesita un índice de Firestore. Revisa la consola.'
  }
  if (code === 'not-found') {
    return 'No encontramos el registro solicitado.'
  }

  if (error instanceof Error && error.message) return error.message
  return 'Ocurrió un error inesperado.'
}

export function reportar(error: unknown, context = 'app') {
  toast(mensajeError(error), 'error')
  console.error(`[VueBank:${context}]`, error)
}
