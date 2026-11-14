# Plan de pruebas del frontend

Documento de trabajo para la entrega de **10 pruebas unitarias + 2 de integración**
del frontend de NexStay (Electron + React + TypeScript).

## Alcance

- Solo `apps/desktop/src/renderer` (UI, hooks, utilidades y capa API del cliente).
- No se prueban `main` ni `preload` de Electron.
- Runner: **Vitest + Testing Library + jsdom**.

## Cómo ejecutar

Desde la raíz del repositorio, ejecuta primero todas las pruebas:

```bash
npm test
```

Para generar el reporte de cobertura:

```bash
npm run test:coverage
```

La salida agrupa los archivos por **unitarias** e **integración**, muestra el
responsable y el avance (`aprobadas/total`) de cada uno, y deja el detalle de los
fallos debajo del resumen.

Para ejecutar un caso individual en PowerShell, usa `npm.cmd` y `--testNamePattern="texto del caso"`. Asi el filtro llega a Vitest: se ejecuta un caso y los demas quedan omitidos.

## Estructura

```
apps/desktop/
├── vitest.config.mts
└── tests/
    ├── setup.ts                 # limpieza global (solo Jonier)
    ├── reporters/
    │   └── grouped.ts           # salida agrupada por categoría y responsable
    ├── helpers/
    │   ├── fixtures.ts          # datos de ejemplo
    │   ├── mocks.ts             # puente IPC, fetch, respuestas
    │   └── render.tsx           # render con AuthProvider
    ├── unit/                    # 10 pruebas unitarias
    └── integration/             # 2 pruebas de integración
```


### Pruebas de Belladira

#### Todas las pruebas de Belladira

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts tests/unit/dashboard-metrics.test.ts tests/unit/stay-account.test.ts
```

#### Suites completas

**U1 — Formatos (`6/6`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts
```

Prueba formatos de moneda, fechas, rangos de fechas, tiempo transcurrido y
fecha/hora numérica.

**U2 — Métricas del dashboard (`8/8`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts
```

Prueba métricas de habitaciones, ventas del día, cuentas por cobrar y estados
de lavandería.

**U3 — Cuenta de hospedaje (`7/7`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts
```

Prueba cargos de habitación, ventas fiadas, lavandería, anticipos, pagos y
saldo de una estancia.

#### Casos específicos

**U1 — `format.test.ts`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts --testNamePattern="formatCOP redondea"
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts --testNamePattern="formatCOP funciona"
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts --testNamePattern="formatDate, formatDateShort"
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts --testNamePattern="formatDateRange"
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts --testNamePattern="formatElapsed"
npm.cmd test --workspace @sapay/desktop -- tests/unit/format.test.ts --testNamePattern="formatDateTimeNumeric"
```

Los casos validan, respectivamente, redondeo y símbolo de moneda; cero y
negativos; formatos de fecha; rangos y estado `En curso`; tiempo transcurrido;
y formato numérico de fecha/hora. Cada comando ejecuta un solo caso y muestra
`1` aprobado y los demás omitidos.

**U2 — `dashboard-metrics.test.ts`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="computeRoomMetrics cuenta"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="computeRoomMetrics devuelve 0%"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="isToday reconoce"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="computeTodaySalesRevenue"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="computePendingReceivable suma"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="computePendingReceivable nunca"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="selectActiveLaundry"
npm.cmd test --workspace @sapay/desktop -- tests/unit/dashboard-metrics.test.ts --testNamePattern="getLaundryBadge"
```

Los casos validan métricas de habitaciones con y sin datos; fecha actual;
ventas de contado del día; saldo pendiente con sus componentes y límite
inferior; exclusión de lavandería entregada; y etiquetas de lavandería. Cada
comando ejecuta un solo caso y muestra `1` aprobado y los demás omitidos.

**U3 — `stay-account.test.ts`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="estancia ACTIVA"
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="estancia FINALIZADA"
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="suma solo ventas"
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="suma la lavanderia"
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="aplica el credito"
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="resta los pagos"
npm.cmd test --workspace @sapay/desktop -- tests/unit/stay-account.test.ts --testNamePattern="balance nunca"
```

Los casos validan el cálculo de estancias activas y finalizadas; ventas fiadas;
lavandería; crédito de reserva; pagos parciales, cargos y saldo; y que el
saldo no sea negativo. Cada comando ejecuta un solo caso y muestra `1` aprobado
y los demás omitidos.

### Pruebas de Harold

#### Todas las pruebas de Harold

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts tests/unit/auth-interceptors.test.ts tests/unit/settings-cache.test.tsx
```

#### Suites completas

**U4 — Cliente API (`8/8`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts
```

Prueba headers, token, serialización JSON, respuestas y errores de la capa API.

**U5 — Interceptores de autenticación (`6/6`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts
```

Prueba el token en `fetch`, respuestas `401`/`403`, limpieza de sesión y
protección contra doble instalación del interceptor.

**U6 — Cache de configuración (`5/5`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/settings-cache.test.tsx
```

Prueba la cache compartida de configuración, invalidación, eventos y
`useHotelBrand`.

#### Casos específicos

**U4 — `api-client.test.ts`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="apiRequest agrega"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="apiRequest no agrega"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="apiRequest serializa"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="apiRequest devuelve JSON"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="apiRequest devuelve texto"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="ApiError con status"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="mensaje generico"
npm.cmd test --workspace @sapay/desktop -- tests/unit/api-client.test.ts --testNamePattern="setStoredToken/getStoredToken"
```

Los casos validan headers con y sin autenticación; body JSON; respuestas JSON y
de texto; errores `ApiError`; mensaje genérico; y almacenamiento del token. Cada
comando ejecuta un solo caso y muestra `1` aprobado y los demás omitidos.

**U5 — `auth-interceptors.test.ts`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts --testNamePattern="adjunta el token"
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts --testNamePattern="no sobrescribe"
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts --testNamePattern="401 en /auth/login"
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts --testNamePattern="401 en una ruta privada"
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts --testNamePattern="403 emite forbidden"
npm.cmd test --workspace @sapay/desktop -- tests/unit/auth-interceptors.test.ts --testNamePattern="dos veces"
```

Los casos validan adjuntar y preservar tokens; el tratamiento de `401` público
y privado; el evento `403`; y que el interceptor no se duplique. Cada comando
ejecuta un solo caso y muestra `1` aprobado y los demás omitidos.

**U6 — `settings-cache.test.tsx`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/settings-cache.test.tsx --testNamePattern="llama a la API solo"
npm.cmd test --workspace @sapay/desktop -- tests/unit/settings-cache.test.tsx --testNamePattern="comparte la misma promesa"
npm.cmd test --workspace @sapay/desktop -- tests/unit/settings-cache.test.tsx --testNamePattern="setSettingsCache evita"
npm.cmd test --workspace @sapay/desktop -- tests/unit/settings-cache.test.tsx --testNamePattern="invalidateSettings"
npm.cmd test --workspace @sapay/desktop -- tests/unit/settings-cache.test.tsx --testNamePattern="useHotelBrand devuelve"
```

Los casos validan una única llamada API; promesas paralelas compartidas; uso de
la cache; invalidación y evento; y nombre/logo del hotel. Cada comando ejecuta
un solo caso y muestra `1` aprobado y los demás omitidos.

### Pruebas de Jonier

#### Todas las pruebas de Jonier

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts tests/unit/permissions.test.tsx tests/integration/auth-flow.test.tsx
```

#### Suites completas

**U7 — Acceso a rutas (`7/7`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts
```

Comprueba jerarquía de roles, rutas públicas y protegidas, búsqueda de rutas,
filtrado del catálogo y claves sin duplicados.

**U8 — Permisos (`7/7`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx
```

Comprueba permisos de CLEANING, RECEPTION y ADMIN, roles ausentes, módulos
inexistentes y el hook `usePermissions` con opciones y con `AuthProvider`.

**I1 — Flujo de autenticación (`4/4`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/integration/auth-flow.test.tsx
```

Comprueba login como ADMIN y CLEANING, módulos visibles por rol, credenciales
inválidas y cierre de sesión. Total: **18 casos en 3 archivos**.

#### Casos específicos

**U7 — `roles-access.test.ts`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="respeta la jerarquía"
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="rutas públicas"
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="no declaran roles"
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="roles permitidos"
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="busca una ruta"
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="filtra el catálogo"
npm.cmd test --workspace @sapay/desktop -- tests/unit/roles-access.test.ts --testNamePattern="claves únicas"
```

**U8 — `permissions.test.tsx`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="cuando no hay rol"
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="módulos que no existen"
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="limita CLEANING"
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="permite a RECEPTION"
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="permite a ADMIN"
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="expone el rol, sus indicadores y permisos cuando recibe opciones"
npm.cmd test --workspace @sapay/desktop -- tests/unit/permissions.test.tsx --testNamePattern="AuthProvider"
```

**I1 — `auth-flow.test.tsx`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/integration/auth-flow.test.tsx --testNamePattern="ADMIN iniciar sesión"
npm.cmd test --workspace @sapay/desktop -- tests/integration/auth-flow.test.tsx --testNamePattern="limita CLEANING"
npm.cmd test --workspace @sapay/desktop -- tests/integration/auth-flow.test.tsx --testNamePattern="credenciales son inválidas"
npm.cmd test --workspace @sapay/desktop -- tests/integration/auth-flow.test.tsx --testNamePattern="cierra la sesión"
```

### Pruebas de Jamilton

#### Todas las pruebas de Jamilton

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/ui-primitives.test.tsx tests/unit/modal-breakpoint.test.tsx tests/integration/checkin-flow.test.tsx
```

#### Suites completas

**U9 — Primitivas de interfaz (`1/1`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/ui-primitives.test.tsx
```

Comprueba las etiquetas y el cambio de valor de `FilterSelect`.

**U10 — Modal (`1/1`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/modal-breakpoint.test.tsx
```

Comprueba que la tecla Escape cierre el modal.

**I2 — Check-in (`1/1`)**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/integration/checkin-flow.test.tsx
```

Comprueba el check-in de un cliente existente hasta la pantalla de éxito.

#### Casos específicos

**U9 — `ui-primitives.test.tsx`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/ui-primitives.test.tsx --testNamePattern="FilterSelect aplica labels personalizados"
```

**U10 — `modal-breakpoint.test.tsx`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/unit/modal-breakpoint.test.tsx --testNamePattern="Modal cierra con la tecla Escape"
```

**I2 — `checkin-flow.test.tsx`**

```bash
npm.cmd test --workspace @sapay/desktop -- tests/integration/checkin-flow.test.tsx --testNamePattern="cliente existente completa el check-in"
```
