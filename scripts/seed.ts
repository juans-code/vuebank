/**
 * Seed de VueBank.
 *
 * Uso:
 *   1. Crea .env.seed en la raíz con FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT y SEED_PASSWORD
 *   2. Descarga la service account y guárdala como scripts/serviceAccount.json
 *   3. npm run seed
 *
 * El script es idempotente: vuelve a crear usuarios, claims, cuentas,
 * directorio, movimientos y transferencias pendientes de demostración.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { applicationDefault, cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

try {
  process.loadEnvFile('.env.seed')
} catch {
  // .env.seed es opcional si ya existen las variables en el entorno.
}

const projectId = process.env.FIREBASE_PROJECT_ID
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT
const password = process.env.SEED_PASSWORD ?? 'VueBank2026!'

if (!projectId) {
  console.error('Falta FIREBASE_PROJECT_ID. Crea .env.seed con las variables del README.')
  process.exit(1)
}

const usingEmulators = Boolean(
  process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST,
)

const credential = serviceAccountPath
  ? cert(JSON.parse(readFileSync(resolve(serviceAccountPath), 'utf8')))
  : usingEmulators
    ? undefined
    : applicationDefault()

initializeApp({
  ...(credential ? { credential } : {}),
  projectId,
})

const authAdmin = getAuth()
const db = getFirestore()

type SeedRole = 'client' | 'analyst' | 'admin'

interface SeedUser {
  key: string
  email: string
  name: string
  role: SeedRole
}

const users: SeedUser[] = [
  { key: 'c1', email: 'cliente1@vuebank.pe', name: 'Luis Miller', role: 'client' },
  { key: 'c2', email: 'cliente2@vuebank.pe', name: 'Ana Torres', role: 'client' },
  { key: 'an', email: 'analista@vuebank.pe', name: 'María Quispe', role: 'analyst' },
  { key: 'ad', email: 'admin@vuebank.pe', name: 'Carlos Rojas', role: 'admin' },
]

interface SeedAccount {
  id: string
  userKey: string
  alias: string
  number: string
  currency: 'PEN' | 'USD'
}

const accounts: SeedAccount[] = [
  { id: 'acc_c1_pen', userKey: 'c1', alias: 'Cuenta de ahorros', number: '0011000100014521', currency: 'PEN' },
  { id: 'acc_c1_pen2', userKey: 'c1', alias: 'Cuenta sueldo', number: '0011000100031122', currency: 'PEN' },
  { id: 'acc_c1_usd', userKey: 'c1', alias: 'Ahorro en dólares', number: '0011000100028834', currency: 'USD' },
  { id: 'acc_c2_pen', userKey: 'c2', alias: 'Cuenta de ahorros', number: '0011000200017712', currency: 'PEN' },
  { id: 'acc_c2_pen2', userKey: 'c2', alias: 'Cuenta sueldo', number: '0011000200034455', currency: 'PEN' },
  { id: 'acc_c2_usd', userKey: 'c2', alias: 'Ahorro en dólares', number: '0011000200026655', currency: 'USD' },
  { id: 'acc_an_pen', userKey: 'an', alias: 'Cuenta del analista', number: '0011000300019901', currency: 'PEN' },
  { id: 'acc_an_usd', userKey: 'an', alias: 'Ahorro USD del analista', number: '0011000300023344', currency: 'USD' },
  { id: 'acc_ad_pen', userKey: 'ad', alias: 'Cuenta del admin', number: '0011000400015566', currency: 'PEN' },
  { id: 'acc_ad_usd', userKey: 'ad', alias: 'Ahorro USD del admin', number: '0011000400027788', currency: 'USD' },
]

interface MovementSeed {
  concept: string
  amountCents: number
  category: string
}

const penPattern: MovementSeed[] = [
  { concept: 'Abono de sueldo', amountCents: 350_000, category: 'Ingresos' },
  { concept: 'Supermercado Plaza', amountCents: -18_500, category: 'Alimentos' },
  { concept: 'Netflix', amountCents: -4_490, category: 'Entretenimiento' },
  { concept: 'Taxi a la oficina', amountCents: -2_300, category: 'Transporte' },
  { concept: 'Farmacia Salud', amountCents: -7_800, category: 'Salud' },
  { concept: 'Recibo de luz', amountCents: -12_500, category: 'Servicios' },
  { concept: 'Transferencia recibida', amountCents: 120_000, category: 'Transferencias' },
  { concept: 'Cena con amigos', amountCents: -15_600, category: 'Restaurantes' },
  { concept: 'Pago de alquiler', amountCents: -95_000, category: 'Vivienda' },
  { concept: 'Abono de sueldo', amountCents: 350_000, category: 'Ingresos' },
  { concept: 'Cine', amountCents: -3_200, category: 'Entretenimiento' },
  { concept: 'Ropa', amountCents: -18_900, category: 'Compras' },
  { concept: 'Internet', amountCents: -8_900, category: 'Servicios' },
  { concept: 'Transferencia recibida', amountCents: 75_000, category: 'Transferencias' },
  { concept: 'Café', amountCents: -1_600, category: 'Restaurantes' },
]

const usdPattern: MovementSeed[] = [
  { concept: 'Abono de sueldo', amountCents: 50_000, category: 'Ingresos' },
  { concept: 'Spotify', amountCents: -1_200, category: 'Entretenimiento' },
  { concept: 'Amazon', amountCents: -3_500, category: 'Compras' },
  { concept: 'Curso online', amountCents: -8_900, category: 'Educación' },
  { concept: 'Hotel', amountCents: -15_000, category: 'Viajes' },
  { concept: 'Transferencia recibida', amountCents: 60_000, category: 'Transferencias' },
  { concept: 'Uber', amountCents: -4_500, category: 'Transporte' },
  { concept: 'App Store', amountCents: -2_500, category: 'Entretenimiento' },
  { concept: 'Restaurante', amountCents: -12_000, category: 'Restaurantes' },
  { concept: 'Abono de sueldo', amountCents: 45_000, category: 'Ingresos' },
  { concept: 'Cafetería', amountCents: -1_800, category: 'Restaurantes' },
  { concept: 'Libros', amountCents: -2_200, category: 'Educación' },
  { concept: 'Suscripción', amountCents: -3_000, category: 'Servicios' },
  { concept: 'Transferencia recibida', amountCents: 30_000, category: 'Transferencias' },
  { concept: 'Compras varias', amountCents: -5_000, category: 'Compras' },
]

const day = 86_400_000
const now = Date.now()

function maskAccount(number: string) {
  return `****${number.slice(-4)}`
}

async function clearCollection(name: string) {
  const snapshot = await db.collection(name).get()
  if (snapshot.empty) return

  let batch = db.batch()
  let count = 0

  for (const document of snapshot.docs) {
    batch.delete(document.ref)
    count += 1
    if (count === 400) {
      await batch.commit()
      batch = db.batch()
      count = 0
    }
  }

  if (count > 0) await batch.commit()
}

async function ensureUser(user: SeedUser) {
  try {
    const existing = await authAdmin.getUserByEmail(user.email)
    await authAdmin.updateUser(existing.uid, {
      displayName: user.name,
      password,
      emailVerified: true,
    })
    await authAdmin.setCustomUserClaims(existing.uid, user.role === 'client' ? null : { role: user.role })
    return existing.uid
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code !== 'auth/user-not-found') throw error

    const created = await authAdmin.createUser({
      email: user.email,
      password,
      displayName: user.name,
      emailVerified: true,
    })
    await authAdmin.setCustomUserClaims(created.uid, user.role === 'client' ? null : { role: user.role })
    return created.uid
  }
}

async function main() {
  console.log(`Sembrando datos en el proyecto ${projectId}…`)

  const uidByKey = new Map<string, string>()
  for (const user of users) {
    const uid = await ensureUser(user)
    uidByKey.set(user.key, uid)

    await db.collection('users').doc(uid).set(
      {
        displayName: user.name,
        email: user.email,
        createdAt: Timestamp.fromDate(new Date(now - 120 * day)),
      },
      { merge: true },
    )
  }

  for (const collection of ['accounts', 'accountDirectory', 'transactions', 'transfers']) {
    await clearCollection(collection)
  }

  for (const account of accounts) {
    const uid = uidByKey.get(account.userKey)
    const user = users.find((item) => item.key === account.userKey)
    if (!uid || !user) throw new Error(`No se encontró el usuario ${account.userKey}`)

    const pattern = account.currency === 'PEN' ? penPattern : usdPattern
    const openingCents = account.id.includes('pen2')
      ? 350_000
      : account.currency === 'PEN'
        ? 900_000
        : 150_000
    const movements = pattern.map((movement, index) => ({
      ...movement,
      date: Timestamp.fromDate(new Date(now - (3 + index * 5) * day)),
      type: movement.amountCents < 0 ? ('cargo' as const) : ('abono' as const),
    }))

    const balanceCents =
      openingCents + movements.reduce((total, movement) => total + movement.amountCents, 0)

    await db.collection('accounts').doc(account.id).set({
      ownerId: uid,
      alias: account.alias,
      number: account.number,
      currency: account.currency,
      balanceCents,
      createdAt: Timestamp.fromDate(new Date(now - 120 * day)),
      updatedAt: Timestamp.fromDate(new Date(now - 3 * day)),
    })

    await db.collection('accountDirectory').doc(account.number).set({
      ownerId: uid,
      accountId: account.id,
      holderName: user.name,
      currency: account.currency,
    })

    for (const [index, movement] of movements.entries()) {
      await db.collection('transactions').doc(`${account.id}-seed-${index}`).set({
        ownerId: uid,
        accountId: account.id,
        transferId: null,
        date: movement.date,
        concept: movement.concept,
        amountCents: movement.amountCents,
        type: movement.type,
        category: movement.category,
        currency: account.currency,
      })
    }
  }

  const c1 = uidByKey.get('c1')!
  const c2 = uidByKey.get('c2')!
  const c1Pen = accounts.find((item) => item.id === 'acc_c1_pen')!
  const c2Pen = accounts.find((item) => item.id === 'acc_c2_pen')!
  const c1Usd = accounts.find((item) => item.id === 'acc_c1_usd')!
  const c2Usd = accounts.find((item) => item.id === 'acc_c2_usd')!

  await db.collection('transfers').doc('seed-pending-pen').set({
    ownerId: c1,
    fromOwnerId: c1,
    fromAccountId: c1Pen.id,
    toOwnerId: c2,
    toAccountId: c2Pen.id,
    amountCents: 750_000,
    currency: 'PEN',
    concept: 'Pago de alquiler',
    status: 'pending',
    createdAt: Timestamp.fromDate(new Date(now - day)),
    completedAt: null,
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: null,
    fromLabel: `Cuenta de ahorros · ${maskAccount(c1Pen.number)}`,
    toLabel: `Ana Torres · ${maskAccount(c2Pen.number)}`,
  })

  await db.collection('transfers').doc('seed-pending-usd').set({
    ownerId: c2,
    fromOwnerId: c2,
    fromAccountId: c2Usd.id,
    toOwnerId: c1,
    toAccountId: c1Usd.id,
    amountCents: 200_000,
    currency: 'USD',
    concept: 'Servicio de consultoría',
    status: 'pending',
    createdAt: Timestamp.fromDate(new Date(now - 2 * day)),
    completedAt: null,
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: null,
    fromLabel: `Ahorro en dólares · ${maskAccount(c2Usd.number)}`,
    toLabel: `Luis Miller · ${maskAccount(c1Usd.number)}`,
  })

  const totalMovements = accounts.reduce(
    (total, account) => total + (account.currency === 'PEN' ? penPattern.length : usdPattern.length),
    0,
  )

  console.log('\n✓ Seed completado')
  console.log(`  Usuarios: ${users.length}`)
  console.log(`  Cuentas: ${accounts.length}`)
  console.log(`  Movimientos: ${totalMovements}`)
  console.log('  Transferencias pendientes: 2')
  console.log('\nUsuarios de prueba:')
  for (const user of users) {
    console.log(`  ${user.email.padEnd(24)} ${user.role.padEnd(8)} ${password}`)
  }
  console.log('\nRecuerda: las contraseñas también van en el README.')
}

main().catch((error) => {
  console.error('No se pudo ejecutar el seed:', error)
  process.exit(1)
})
