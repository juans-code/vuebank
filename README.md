# VueBank

Banca por internet de demostración construida con **Vue 3 + TypeScript + Firebase** para el
Proyecto Final de Frontend con Vue 3.

> **Estado:** Nivel Normal completo. No se implementaron ítems del Nivel Avanzado.
>
> **URL de producción:** https://vuebank-juan.web.app
>
> **Repositorio:** _pendiente de publicar en GitHub_.

---

## 1. Funcionalidades incluidas

### Autenticación y roles

- Registro, login y logout con Firebase Auth (correo y contraseña).
- Rol leído desde el custom claim del ID token con `getIdTokenResult()` y guardado en Pinia.
- Sin claim = **cliente**; `analyst` = **analista**; `admin` = **administrador** (sembrado, sin
  funciones adicionales porque el rol Admin pertenece al Nivel Avanzado).
- Guards de Vue Router con `meta: { requiresAuth, roles }`.
  - `/approvals` solo para el analista.
  - Vista 403 para cualquier otro rol.
- Menú y acciones condicionados por rol.

### Dashboard del cliente

- Cuentas en **PEN** y **USD** con saldo y número enmascarado (`****4521`).
- Últimos movimientos con acceso al detalle.
- Widget de tipo de cambio con hora de consulta.

### Movimientos

- Filtros por cuenta, tipo (`cargo` / `abono`) y periodo (7, 30 o 90 días).
- Detalle de cada movimiento.
- Paginación con `limit` + `startAfter` y consultas indexadas.

### Transferencias en 3 pasos

1. Formulario con validación.
2. Confirmación con resumen.
3. Voucher con estado (`completed`, `pending` o `rejected`).

Reglas de negocio:

- Solo entre cuentas de la **misma moneda**, propias o de terceros.
- La cuenta de un tercero se valida contra `accountDirectory` por número exacto.
- Transferencia **> S/ 5,000** o **> US$ 1,500** → estado `pending`.
- El saldo **no se descuenta** al crear una transferencia pendiente.
- Al aprobar se vuelve a validar el saldo. Si ya no alcanza, la transferencia se **rechaza
  automáticamente** con un motivo.
- La transferencia inmediata y la aprobación se ejecutan con `runTransaction`: se debita, se
  acredita y se registran los dos movimientos de forma atómica.

### Bandeja del analista

- Transferencias pendientes en tiempo real.
- Aprobar o rechazar con confirmación y motivo opcional.
- Revalidación de saldo y rechazo automático cuando corresponde.

### Tipo de cambio

- API externa: `https://open.er-api.com/v6/latest/USD`, consumida con Axios e interceptor de
  errores.
- Compra = tasa × `0.985`.
- Venta = tasa × `1.015`.
- Tasa en caché de Pinia (15 minutos) con hora de consulta y hora de actualización de la API.
- Conversor PEN ↔ USD informativo.

### Seguridad y sesión

- Números de cuenta enmascarados en toda la interfaz.
- Cero uso de `v-html`.
- Configuración en `.env`; nada sensible en `localStorage`.
- Reglas de Firestore cerradas: cada usuario lee sus cuentas y movimientos; el analista lee lo
  necesario para aprobar.
- `browserSessionPersistence`: la sesión termina al cerrar la pestaña.
- Aviso por inactividad a los **4 minutos** y cierre automático a los **5 minutos**
  (`useIdleTimeout`).

### Calidad

- Rutas con lazy loading.
- `app.config.errorHandler` + `unhandledrejection` con toast.
- Estados de carga, vacío y error en las vistas con datos.
- `.env.development` y `.env.production`.
- Build de producción y rewrite SPA en Firebase Hosting.

---

## 2. Stack

| Capa | Tecnología |
| --- | --- |
| Build | Vite 8 |
| UI | Vue 3 + Composition API + TypeScript |
| Estilos | Tailwind CSS 4 |
| Rutas | Vue Router (lazy loading + guards) |
| Estado | Pinia |
| Formularios | VeeValidate + Zod |
| Backend | Firebase Auth + Firestore |
| Despliegue | Firebase Hosting |
| API externa | ExchangeRate-API (`open.er-api.com`) vía Axios |
| Devtools | `vite-plugin-vue-devtools` |

---

## 3. Requisitos

- Node.js **20.19+** o **22.12+** (recomendado Node 22 LTS o superior).
- npm.
- Firebase CLI (`npm install -g firebase-tools` o `npx firebase-tools`).
- Java 21+ **solo** si se usan los emuladores locales de Firebase.

---

## 4. Puesta en marcha

### 4.1 Crear el proyecto de Firebase

1. Entra a [console.firebase.google.com](https://console.firebase.google.com/) y crea un
   proyecto.
2. **Authentication → Sign-in method → Email/Password**: habilítalo.
3. **Firestore Database → Crear base de datos**: elige modo producción y una región.
4. **Project settings → Your apps → Web**: registra una app web y copia el objeto
   `firebaseConfig`.
5. Opcional: en **Hosting**, revisa el sitio por defecto.

### 4.2 Variables de entorno

El repositorio ya incluye **`.env.development` y `.env.production` completos** para el proyecto
`vuebank-juan`. Si vas a usar otro proyecto de Firebase, reemplaza los seis valores
`VITE_FIREBASE_*` en ambos archivos:

```bash
# .env.development
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

VITE_EXCHANGE_API_URL=https://open.er-api.com/v6
VITE_IDLE_WARN_MS=240000
VITE_IDLE_LOGOUT_MS=300000
VITE_USE_EMULATORS=false
```

Haz lo mismo en `.env.production` antes de compilar para producción.

> Los valores de `firebaseConfig` son públicos; la seguridad real vive en las reglas de
> Firestore. El archivo de service account **nunca** se sube al repositorio.

### 4.3 Instalar dependencias

```bash
npm install
```

### 4.4 Configurar Firebase CLI y desplegar reglas e índices

```bash
npm install -g firebase-tools
firebase login
# El repositorio ya incluye .firebaserc apuntando a vuebank-juan.
# Si usas otro proyecto: cp .firebaserc.example .firebaserc y edita el ID.
firebase deploy --only firestore:rules,firestore:indexes
```

También puedes usar `npx firebase-tools ...` sin instalación global.

### 4.5 Sembrar datos de demostración

El seed crea usuarios, claims, cuentas, directorio, movimientos y dos transferencias pendientes.

1. En Google Cloud Console → **IAM & Admin → Service accounts**, crea una service account con
   permisos de Firebase Admin (para el entorno de demo se suele usar el rol **Editor** o
   **Firebase Admin SDK Administrator Service Agent**).
2. Genera una clave JSON y guárdala como `scripts/serviceAccount.json`.
   - Está en `.gitignore`; **no la subas al repositorio**.
3. Crea `.env.seed` a partir del ejemplo:

```bash
cp .env.seed.example .env.seed
```

```dotenv
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_SERVICE_ACCOUNT=./scripts/serviceAccount.json
SEED_PASSWORD=VueBank2026!
```

4. Ejecuta:

```bash
npm run seed
```

> El seed **borra y vuelve a crear** las colecciones `accounts`, `accountDirectory`,
> `transactions` y `transfers`. No borra los usuarios de Auth. Úsalo solo en el proyecto de
> demostración.

### 4.6 Ejecutar en desarrollo

```bash
npm run dev
```

Abre `http://localhost:5173`.

### 4.7 Compilar y desplegar

```bash
npm run build
firebase deploy --only hosting
```

`firebase.json` ya incluye el rewrite SPA:

```json
"rewrites": [{ "source": "**", "destination": "/index.html" }]
```

Gracias a eso, rutas como `/movimientos` o `/transferir/resultado/:id` sobreviven a una recarga
directa.

---

## 5. Usuarios de prueba

Todos usan la contraseña **`VueBank2026!`**.

| Correo | Rol | Claim | Uso |
| --- | --- | --- | --- |
| `cliente1@vuebank.pe` | Cliente | (sin claim) | Cuentas PEN/USD, transferencias propias y a terceros |
| `cliente2@vuebank.pe` | Cliente | (sin claim) | Receptor de transferencias y pruebas de permisos |
| `analista@vuebank.pe` | Analista | `analyst` | Bandeja `/approvals`, aprobar y rechazar |
| `admin@vuebank.pe` | Admin | `admin` | Sembrado para completar los roles; sin funciones de Nivel Avanzado |

### Cuentas sembradas

| Usuario | Cuenta | Moneda | Saldo inicial |
| --- | --- | --- | --- |
| cliente1 | `0011000100014521` · Cuenta de ahorros | PEN | S/ 16,062.10 |
| cliente1 | `0011000100031122` · Cuenta sueldo | PEN | S/ 10,562.10 |
| cliente1 | `0011000100028834` · Ahorro en dólares | USD | US$ 2,754.00 |
| cliente2 | `0011000200017712` · Cuenta de ahorros | PEN | S/ 16,062.10 |
| cliente2 | `0011000200034455` · Cuenta sueldo | PEN | S/ 10,562.10 |
| cliente2 | `0011000200026655` · Ahorro en dólares | USD | US$ 2,754.00 |

El analista y el admin también tienen cuentas PEN/USD sembradas para que puedan iniciar sesión y
ver el dashboard.

> Los saldos cambian durante la demo. Vuelve a ejecutar `npm run seed` para restaurarlos.

---

## 6. Flujo de demo sugerido (5 minutos)

1. **Cliente:** entra con `cliente1@vuebank.pe`.
   - Muestra el dashboard con cuentas PEN/USD y números enmascarados.
   - Abre **Movimientos**, filtra por cuenta/tipo/periodo y abre un detalle.
2. **Transferencia inmediata:** transfiere, por ejemplo, `S/ 250.50` de la cuenta de ahorros a la
   cuenta sueldo (misma moneda).
   - Verifica el paso de confirmación y el voucher `Completada`.
   - Los saldos cambian de inmediato.
3. **Transferencia pendiente:** transfiere `S/ 7,000.00` a la cuenta de tercero
   `0011000200017712` (Ana Torres).
   - El voucher queda `Pendiente` y el saldo **no** cambia.
4. **Analista:** cierra sesión e ingresa con `analista@vuebank.pe`.
   - Entra a **Aprobaciones**. Verás las transferencias pendientes del seed y la recién creada.
   - Aprueba una: se debita/acredita y se crean los dos movimientos.
   - Rechaza otra con un motivo.
5. **Rechazo automático (opcional):**
   - Como cliente, crea una pendiente por casi todo el saldo (por ejemplo `S/ 16,000`).
   - Haz un gasto inmediato que deje el saldo por debajo del monto pendiente.
   - Como analista, intenta aprobarla: se rechaza automáticamente por saldo insuficiente.
6. **403:** con un cliente, visita `/approvals`. Se muestra la vista de acceso denegado.
7. **Tipo de cambio:** muestra compra/venta, la hora de consulta y el conversor.
8. **Recarga profunda:** recarga `/movimientos` o un voucher directamente; Firebase Hosting
   devuelve `index.html` y la ruta se mantiene.

---

## 7. Modelo de Firestore

```text
users/{uid}
  displayName, email, createdAt

accounts/{accountId}
  ownerId, alias, number, currency, balanceCents,
  createdAt, updatedAt, lastTransferId?

accountDirectory/{number}
  ownerId, accountId, holderName, currency

transactions/{transferId-cargo | transferId-abono}
  ownerId, accountId, transferId, date, concept,
  amountCents (con signo), type ('cargo' | 'abono'),
  category, currency

transfers/{transferId}
  ownerId, fromOwnerId, fromAccountId, toOwnerId, toAccountId,
  amountCents, currency, concept,
  status ('pending' | 'completed' | 'rejected'),
  createdAt, completedAt, reviewedBy, reviewedAt, rejectionReason,
  fromLabel, toLabel
```

Decisiones:

- Los montos se guardan en **céntimos enteros** (`balanceCents`, `amountCents`). El helper
  `src/lib/money.ts` convierte, formatea y enmascara.
- `accountDirectory` permite buscar una cuenta de tercero por número exacto sin exponer un
  listado completo.
- Los movimientos usan IDs deterministas (`<transferId>-cargo` y `<transferId>-abono`) para que
  las reglas puedan exigir que existan en la misma transacción.
- Las transferencias guardan `fromLabel` / `toLabel` para que el voucher no dependa de leer
  cuentas ajenas.

---

## 8. Reglas de Firestore

Archivo: `firestore.rules`.

Resumen:

- Todo requiere sesión iniciada; el resto se deniega por defecto.
- `users`: cada usuario lee su perfil; el analista puede leerlos para la bandeja.
- `accounts`: lectura del dueño o del analista. Crear/eliminar está prohibido. Actualizar solo
  dentro de una transferencia completada:
  - el saldo debe cambiar exactamente en `amountCents`;
  - la cuenta contraria debe moverse en el mismo instante;
  - deben existir los movimientos `<transferId>-cargo` y `<transferId>-abono`.
- `transactions`: lectura del dueño o del analista. Crear solo si la transferencia está
  `completed` y los datos coinciden con origen/destino. No se actualizan ni eliminan.
- `transfers`: lectura del dueño o del analista. El cliente crea la transferencia con el umbral
  correcto y, si es inmediata, **moviendo los saldos y creando ambos movimientos** en la misma
  transacción. El analista solo puede pasar de `pending` a `completed` o `rejected`, y el paso a
  `completed` exige los cambios de saldo y los movimientos.
- `accountDirectory`: solo `get` por número exacto; `list`, `create`, `update` y `delete`
  prohibidos.
- No hay modo de prueba abierto.

Para desplegar:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

---

## 9. Estructura del proyecto

```text
vuebank/
├─ docs/                     Capturas para el README
├─ public/favicon.svg
├─ scripts/
│  └─ seed.ts                Seed idempotente de usuarios, cuentas y movimientos
├─ src/
│  ├─ components/            Header, tarjetas, listas, diálogos, toasts, estados
│  ├─ composables/           useAccounts, usePendingTransfers, useIdleTimeout, useDebounced
│  ├─ lib/                   money, dates, exchange, transfers, movements, schemas, errors
│  ├─ router/                Rutas lazy + guards por rol
│  ├─ stores/                auth (claims) y exchange (caché)
│  ├─ views/                 Login, registro, dashboard, movimientos, transferencias,
│  │                         aprobaciones, tipo de cambio, 403 y 404
│  ├─ firebase.ts            Inicialización y conexión opcional a emuladores
│  ├─ types.ts               Tipos del dominio
│  ├─ App.vue
│  └─ main.ts
├─ firebase.json             Hosting + rewrite SPA + emuladores
├─ firestore.rules
├─ firestore.indexes.json
├─ .env.development
├─ .env.production
└─ .env.example
```

---

## 10. Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Type-check con `vue-tsc` + build de producción |
| `npm run type-check` | Solo verificación de tipos |
| `npm run preview` | Previsualiza el build |
| `npm run seed` | Siembra usuarios, claims, cuentas, movimientos y pendientes |

---

## 11. Emuladores locales (opcional)

Útil para probar sin tocar el proyecto real. Requiere Java 21+.

```bash
firebase emulators:start --only auth,firestore --project demo-vuebank
```

En otra terminal:

```dotenv
# .env.development.local (ignorado por git)
VITE_USE_EMULATORS=true
```

```dotenv
# .env.seed
FIREBASE_PROJECT_ID=demo-vuebank
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
SEED_PASSWORD=VueBank2026!
```

```bash
npm run seed
npm run dev
```

`src/firebase.ts` conecta Auth y Firestore a los emuladores solo cuando
`VITE_USE_EMULATORS=true` y está en modo desarrollo. En producción la bandera debe quedar en
`false`.

---

## 12. Capturas

### Inicio de sesión

![Login de VueBank](docs/login.png)

### Dashboard del cliente

![Dashboard de VueBank](docs/dashboard.png)

### Movimientos y filtros

![Movimientos](docs/movimientos.png)

### Detalle de un movimiento

![Detalle de movimiento](docs/movimiento-detalle.png)

### Nueva transferencia (3 pasos)

![Formulario de transferencia](docs/transferencia-formulario.png)

### Voucher de una transferencia pendiente

![Transferencia pendiente](docs/transferencia-pendiente.png)

### Bandeja del analista

![Aprobaciones](docs/aprobaciones.png)

### Tipo de cambio

![Tipo de cambio](docs/tipo-cambio.png)

### Vue Devtools con el estado de Pinia

Captura tomada desde la pestaña **Pinia** de Vue Devtools (`vite-plugin-vue-devtools`), con el
store `auth` y sus getters (`isAuthenticated`, `roleLabel`).

![Vue Devtools - Pinia](docs/devtools-pinia.png)

---

## 13. Uso de IA

Este proyecto se desarrolló con asistencia de IA como copiloto. **Antes de entregar, revisa y
ajusta esta sección para que refleje tu experiencia real y puedas defender cada línea.**

### Herramientas usadas

- **OpenCode** (agente de código con modelo DeepSeek V4.1 Flash) para scaffolding, componentes,
  vistas, reglas de Firestore, seed y documentación.
- Documentación oficial de Vue 3, Vue Router, Pinia, Firebase, VeeValidate, Zod y Tailwind como
  referencia.

### Partes asistidas por IA

- Scaffold de Vite + Vue 3 + TypeScript.
- Configuración de Firebase, rutas, stores y composables.
- Componentes y vistas del Nivel Normal.
- Reglas de Firestore con `getAfter()`.
- Script de seed y este README.

### Ejemplo concreto de código generado que se tuvo que corregir

**Problema:** el primer adaptador de Zod para VeeValidate estaba tipado así:

```ts
validate: (value: unknown) => Promise<{
  issues?: ReadonlyArray<StandardIssue>
  value?: unknown
}>
```

**Qué estaba mal:** Zod 4 implementa Standard Schema y puede devolver el resultado de forma
**síncrona**. Al compilar con `vue-tsc`, TypeScript falló porque `FailureResult` no era una
`Promise` (le faltaban `then`, `catch`, `finally`).

**Corrección:** se aceptó la unión síncrona/asíncrona y se hizo `await` del resultado:

```ts
validate: (value: unknown) =>
  | { issues?: ReadonlyArray<StandardIssue>; value?: unknown }
  | Promise<{ issues?: ReadonlyArray<StandardIssue>; value?: unknown }>
```

También se corrigió el primer borrador de reglas, que solo comprobaba que el usuario estuviera
autenticado y permitía demasiado. La versión final exige que la transferencia esté `completed`,
que los saldos cambien exactamente en el monto, que la cuenta contraria se mueva en el mismo
instante y que existan los dos movimientos. Esto se validó con pruebas en los emuladores.

### Partes revisadas y validadas sin generación directa

- Definición del alcance (solo Nivel Normal) y datos de demostración.
- Pruebas funcionales de login, transferencias, aprobación, rechazo automático, 403, filtros y
  recarga de rutas.
- Pruebas de seguridad con los emuladores: lectura de cuentas ajenas, edición directa de saldos,
  transferencias fuera del umbral y transferencias sin movimientos.
- Despliegue y configuración del proyecto real de Firebase, verificados con pruebas E2E en
  producción.

### Integridad

- El proyecto es individual.
- No se copió la aplicación de clase `modulo-3/banquito`; solo se tomaron patrones visuales.
- La service account no se versiona.
- El historial de commits debe mostrar avance progresivo; evita un único commit final.

---

## 14. Checklist de entrega

- [x] Proyecto de Firebase creado y Auth Email/Password habilitado.
- [x] `.env.development` y `.env.production` completos.
- [x] `firebase deploy --only firestore:rules,firestore:indexes` ejecutado.
- [x] `npm run seed` ejecutado con la service account.
- [x] `npm run build` sin errores.
- [x] `firebase deploy --only hosting` ejecutado.
- [x] URL de producción agregada al inicio del README.
- [ ] Repositorio publicado en GitHub (público o con acceso al docente).
- [x] Captura de Vue Devtools/Pinia incluida en `docs/devtools-pinia.png`.
- [x] Flujo de demo probado con los cuatro usuarios.
- [ ] Sección **Uso de IA** revisada y ajustada.
- [x] Historial de commits progresivo.

---

## 15. Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La app muestra “Falta configurar Firebase” | Faltan variables `VITE_FIREBASE_*` | Completa `.env.development` y reinicia Vite |
| `auth/configuration-not-found` | Email/Password deshabilitado | Actívalo en Firebase Authentication |
| `auth/invalid-api-key` | API key incorrecta o de otro proyecto | Revisa `.env` |
| `permission-denied` al leer datos | Reglas no desplegadas o usuario sin permiso | Despliega `firestore.rules`; revisa el rol |
| “La consulta necesita un índice” | Faltan índices compuestos | Despliega `firestore.indexes.json` o crea el índice desde el enlace de la consola |
| El login funciona pero no hay cuentas | Usuario nuevo sin seed | Usa `cliente1@vuebank.pe` o ejecuta el seed |
| El rol sigue siendo Cliente | Token anterior al cambio de claims | Cierra sesión y vuelve a entrar |
| Recargar `/movimientos` da 404 | Falta el rewrite SPA | Revisa `firebase.json` y vuelve a desplegar Hosting |
| El seed falla con credenciales | Falta service account o ruta incorrecta | Revisa `.env.seed` y `scripts/serviceAccount.json` |
| El emulador no arranca | Falta Java | Instala Java 21+ |

---

## 16. Notas y limitaciones

- No se usan Cloud Functions ni el plan Blaze: las transferencias se ejecutan en el cliente con
  `runTransaction` y las reglas validan la atomicidad.
- El analista puede leer cuentas y movimientos de otros usuarios para poder aprobar; no existe
  una consola de administración.
- Un usuario recién registrado no recibe cuentas automáticamente; el seed es el mecanismo de
  demo.
- El tipo de cambio es informativo; no se ejecutan compras ni ventas de divisas.
- La verificación de correo y el restablecimiento de contraseña no forman parte del Nivel Normal
  implementado.
- El rol `admin` está sembrado, pero sus funciones (bloqueo de cuentas y límites) pertenecen al
  Nivel Avanzado y no se implementaron.
