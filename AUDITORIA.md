# Auditoría técnica — INGELOP_EIRL

**Fecha:** 2026-12-03
**Alcance:** backend (`backend/`), intranet (`frontend/`), web pública PHP (`web/`), base de datos y dependencias.
**Modo:** solo lectura. No se modificó ningún archivo del proyecto; `git status` estaba limpio antes de empezar.
**Entorno:** macOS · Node v26.4.0 · Docker 29.5.3 · PostgreSQL 16 (Docker) · API `:4000` · intranet `:5174` (el `:5173` lo ocupaba otro proyecto) · web PHP `:8080`.

> **Conclusión general:** el sistema está en buen estado.
> - Compila sin errores y pasa los **423 tests e2e** y los **4 tests del CMS**.
> - En las **88 visitas** del navegador headless (intranet y web, a 1440 px y 375 px) no hubo errores de consola, peticiones fallidas ni desbordes horizontales de página.
> - **No hay hallazgos críticos explotables.** Lo más importante es actualizar las dependencias vulnerables, conseguir que `test:cms:web` se pueda ejecutar y añadir una CSP a la intranet.

---

## 1. Resumen de verificaciones automáticas

| Comando | Resultado | Detalle |
|---|---|---|
| `npm --prefix backend run typecheck` | ✅ | 0 errores (3 s) |
| `npm --prefix frontend run typecheck` | ✅ | 0 errores (2 s) |
| `npm run build` | ✅ | Backend y frontend compilan (5 s). Aviso de Vite: chunks > 500 kB (ver B1) |
| `npm run test:e2e` | ✅ | **423 pruebas OK, 0 fallidas** (8 s) |
| `npm run test:cms` | ✅ | 4/4 pruebas OK |
| `npm run test:cms:web` | ❌ | `Error: spawn php ENOENT`: PHP no está instalado en el Mac (ver A2). 0/1 |
| `npm audit` (raíz) | ❌ | 2 **critical**: `shell-quote` a través de `concurrently` (solo desarrollo) |
| `npm audit` (backend) | ❌ | 1 critical (`cross-spawn`) y 5 high (`effect` vía `prisma`, `zod`, `@asteasolutions/zod-to-openapi`) |
| `npm audit` (frontend) | ❌ | 2 high (`react-router`, `zod`) y 2 moderate (`uuid` vía `exceljs`) |
| `prisma migrate status` | ✅ | 16 migraciones, «Database schema is up to date» |
| `prisma migrate diff` (BD → `schema.prisma`) | ✅ | Migración vacía: el esquema y las migraciones coinciden |
| Prueba visual headless (88 visitas) | ✅ | 0 errores de consola, 0 respuestas 4xx/5xx inesperadas, 0 desbordes horizontales |
| Enlaces internos (64 URLs) | ✅ | Todas responden 200 (el único 404 es la URL inventada para probar la página 404) |

Los logs completos y las capturas de pantalla están fuera del proyecto, en `/private/tmp/claude-501/s/348217538062/scratchpad/audit/` y `/private/tmp/claude-501/s/348217538062/scratchpad/visual/shots/`.

---

## 2. Hallazgos por severidad

### 🔴 Crítico

No se encontraron hallazgos críticos explotables. `npm audit` marca 3 vulnerabilidades como *critical*, pero las tres afectan solo a herramientas de desarrollo. Se detallan en M4.

### 🟠 Alto

#### A1. `zod` vulnerable en el backend, que valida datos de usuarios no autenticados
- **Dónde:** `backend/package.json` (`"zod": "^3.25.76"`). Se usa en todas las rutas mediante `validate()`, también en las públicas `POST /auth/login` y `POST /contacto` (`backend/src/app.ts:58-63`).
- **Evidencia:** `npm audit` (backend): *«Zod can exhaust memory while validating oversized constrained collections» — GHSA-mrhx-c7xc-m3w5, zod <4.6.6, Severity: high*.
- **Impacto:** una petición diseñada para ello podría agotar la memoria de la API (DoS). El límite `express.json({ limit: '1mb' })` (`backend/src/app.ts:44`) lo reduce, pero no lo elimina. **[por confirmar]** si es explotable con 1 MB.
- **Arreglo propuesto:** migrar a `zod@4.6.7+` junto con `@asteasolutions/zod-to-openapi@8`. Es un cambio incompatible: hay que revisar los esquemas y volver a correr `test:e2e` y `test:cms`. Haría lo mismo en el frontend.

#### A2. El test de integración CMS ↔ web PHP no se puede ejecutar en esta máquina
- **Dónde:** `scripts/test-cms-web.cjs`, que lanza `php -S` con el binario local.
- **Evidencia:** `Error: spawn php ENOENT … spawnargs: [ '-d', 'session.save_path=…', '-S', '127.0.0.1:54738' …]`. `which php` → `php not found`.
- **Impacto:** las páginas PHP que publica el CMS quedan sin cobertura de tests. Un cambio en el CMS podría romper la web pública sin que nadie lo note.
- **Arreglo propuesto:** una de estas dos opciones:
  - instalar PHP 8.3 en el Mac (`brew install php`);
  - adaptar el script para que, si falta `php`, use el contenedor `php:8.3-cli` (`docker run --rm -v …`).

  Documentar el requisito en el README.

### 🟡 Medio

#### M1. `react-router` 7.18.4 con avisos de seguridad
- **Dónde:** `frontend/package.json` (`"react-router": "^7.18.4"`).
- **Evidencia:** `npm audit` (frontend): GHSA-2rq8-3rm6-2w8f (DoS en el renderizado SSR) y GHSA-qhgm-jj2j-75wj (*prototype pollution* en turbo-stream), Severity: high.
- **Impacto:** la intranet es una SPA sin SSR, así que el riesgo real es bajo **[por confirmar]**. Aun así, `npm audit` seguirá fallando y puede bloquear un pipeline de CI.
- **Arreglo propuesto:** subir a la versión parcheada de 7.x (`npm audit fix` en `frontend/`; según el audit, no rompe nada) y volver a probar la navegación.

#### M2. Token de sesión en `localStorage` y la intranet sin Content-Security-Policy
- **Dónde:** `frontend/src/api/client.ts:5-17` (`localStorage.setItem('ingelop.token', …)`) y `deploy/Caddyfile:7-10`. Las cabeceras incluyen HSTS, `nosniff` y `X-Frame-Options`, pero **no hay `Content-Security-Policy`**.
- **Evidencia:** las líneas citadas. No se encontró ningún `dangerouslySetInnerHTML`, `innerHTML` ni `eval(` en `frontend/src` (grep vacío), así que hoy no hay un XSS conocido.
- **Impacto:** si en el futuro entrara un XSS (por ejemplo, una librería comprometida), el atacante podría leer el JWT, que dura 8 h, y suplantar a la jefatura.
- **Arreglo propuesto:** añadir en Caddy, para la intranet, una CSP estricta (`default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'self'`). A medio plazo, valorar una cookie `HttpOnly` + `SameSite=Strict`.

#### M3. El seed tarda unos 5 minutos en terminar aunque acaba enseguida
- **Dónde:** `backend/prisma/seed.ts:543-549` (`.finally(() => prisma.$disconnect())`) y `backend/src/config/prismaCliente.ts:11` (`idleTimeoutMillis: 300_000`).
- **Evidencia:** al ejecutar `npm run db:seed`, se imprimió «✅ Seed completado», pero el proceso no terminó hasta superar el límite de 300 s de la herramienta. El tiempo coincide con los 300 000 ms de inactividad del pool de `pg`. **[por confirmar la causa exacta]**
- **Impacto:** `db:seed` y `db:reset` parecen colgados, y en CI o en un despliegue pueden fallar por timeout.
- **Arreglo propuesto:** en el seed, crear el cliente con un `idleTimeoutMillis` corto, o cerrar explícitamente el pool del adaptador, o terminar con `process.exit(0)` después de `$disconnect()`.

#### M4. Vulnerabilidades *critical* en herramientas de desarrollo
- **Evidencia:**
  - raíz: `shell-quote` 1.8.4–1.10.0 (GHSA-pqg4-j6r4-53mv), a través de `concurrently` 10.0.5;
  - backend: `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m, solo Windows), a través de `prisma` → `@prisma/dev` → `foreground-child`, y `effect` <=3.22 (ReDoS), a través de `@prisma/config`.
- **Impacto:** solo afectan a herramientas que se usan en desarrollo (concurrently y la CLI de Prisma), no a la API en ejecución. Aun así, marcan el proyecto como vulnerable en cualquier escaneo.
- **Arreglo propuesto:**
  - `npm audit fix` en la raíz; según el audit, no rompe nada.
  - Para Prisma, **no** aplicar `--force`, porque bajaría a prisma 6.12. Conviene esperar la versión 7.x parcheada y anotar la excepción.

### 🟢 Bajo

#### B1. Bundles grandes en la intranet
- **Evidencia (salida de `npm run build`):**
  - `exceljs.min-*.js` 929 kB (gzip 256 kB);
  - `index-*.js` 386 kB;
  - `Charts-*.js` 377 kB;
  - aviso: *«Some chunks are larger than 500 kB after minification»*.
- **Impacto:** primera carga más lenta en móvil. `exceljs` ya se carga solo cuando hace falta (`frontend/src/lib/importarExcel.ts:26`), así que solo pesa cuando se importa un Excel.
- **Arreglo propuesto:** cargar `Charts` (recharts) solo cuando se necesite y revisar los íconos de `lucide-react` incluidos en `index`. Opcionalmente, ajustar `build.chunkSizeWarningLimit`.

#### B2. Contraseña fija de PostgreSQL en el compose local
- **Dónde:** `docker-compose.yml:8` (`POSTGRES_PASSWORD: …`).
- **Impacto:** bajo; es solo para local. Producción usa una variable obligatoria (`deploy/docker-compose.prod.yml:20`). El riesgo es que el puerto `5432` queda expuesto en todas las interfaces (`0.0.0.0:5432`) en redes compartidas.
- **Arreglo propuesto:** publicar el puerto solo en `127.0.0.1:5432:5432` y leer la contraseña de una variable.

#### B3. Versión de Node sin fijar
- **Evidencia:** se ejecutó con Node v26.4.0. El README pide 20.19+. No hay campo `engines` en ningún `package.json`.
- **Arreglo propuesto:** añadir `"engines": { "node": ">=20.19 <27" }` y un `.nvmrc` con la versión de producción.

#### B4. Paquetes obsoletos
- **Evidencia:** avisos de `npm install` sobre `uuid@8.3.2`, `glob@7.2.3`, `inflight@1.0.6`, `rimraf@2.7.1`, `fstream@1.0.12` y `lodash.isequal`, todos dependencias de `exceljs` en el frontend.
- **Arreglo propuesto:** seguir las versiones nuevas de `exceljs` o valorar una alternativa más ligera para importar Excel.

### ✅ Comprobado sin problemas
- **Autenticación y autorización:**
  - todas las rutas no públicas pasan por `verifyToken` (`backend/src/app.ts:66`);
  - el token se invalida si el usuario está inactivo o cambió su contraseña (`backend/src/middlewares/auth.ts:34-49`);
  - las rutas por id sin `requireProjectAccess` validan el acceso en el servicio: `obtenerConAcceso` (presupuestos), `obtenerSprintConAcceso` (actividades) y `assertProjectAccess` (evidencias, documentos, planos, contrato).
- **Validación:** las mutaciones usan `validate()` con Zod; las de varias líneas también. Las subidas de archivos validan la extensión, el tipo MIME y la firma del archivo, y limitan el tamaño.
- **Rate limit:** login, contacto, recuperación y cambio de contraseña, más bloqueo por cuenta (`backend/src/middlewares/rateLimit.ts`).
- **CORS:** lista blanca por variable de entorno (`backend/src/config/cors.ts`).
- **Secretos:** no hay ninguno escrito en el código; solo contraseñas de prueba en los scripts de test. Los `.env` nunca se subieron a git.
- **Web PHP:**
  - todas las salidas dinámicas pasan por `e()` (`htmlspecialchars`, `web/includes/config.php:114`);
  - los íconos salen de una lista blanca (`web/includes/iconos.php:29`);
  - los enlaces del CMS se filtran con `cms_enlace_seguro` (`web/includes/cms.php:33`);
  - el formulario tiene CSRF (`web/includes/contacto-form.php:17`);
  - `.htaccess` define `nosniff`, `X-Frame-Options` y `Referrer-Policy`.
- **Prisma:** el esquema y las migraciones están sincronizados.

---

## 3. Frontend / UX (base para el rediseño)

Fuente: capturas headless a 1440 px y 375 px más una revisión automática de accesibilidad. Los conteos son por página.

### Intranet (`frontend/`)
| # | Problema | Dónde | Evidencia |
|---|---|---|---|
| U1 | **Las tablas no se adaptan a móvil**: a 375 px la tabla tiene scroll horizontal y la columna RUC/DNI queda cortada | `/clientes` (y en general las páginas con tablas) | captura `app_clientes_375.jpg` |
| U2 | **Las pestañas del proyecto se cortan** («Planificac…») a 375 px, sin indicador de que se pueden desplazar | `/proyectos/:id/*` | captura `app_proyectos_4_375.jpg` |
| U3 | **Tarjetas KPI desalineadas**: «Horas trabajadas este mes» ocupa 2 líneas y baja el número; las alturas no coinciden | Inicio (`DashboardPage`) | captura `app_inicio_1440.jpg` |
| U4 | **Espacio desaprovechado**: «Planos esperando revisión» deja un gran hueco vacío junto a «Entregables vencidos» | Inicio | captura `app_inicio_1440.jpg` |
| U5 | **Texto menor de 12 px** en todas las páginas (5 elementos: etiquetas de sección de la barra lateral, «Jefatura · Mi cuenta») y 13 en el cronograma | Todas, más `/planificacion` | revisión: `texto<12px=5` y `=13` |
| U6 | **Zonas táctiles menores de 32 px** en móvil | Detalle de proyecto (7), Fotos (6), Clientes (3), Inicio (2), Login (1) | revisión: `targets<32px` |
| U7 | **Bajo contraste** en el aviso legal del login y en el copyright sobre fondo oscuro | `/login` | captura `login_1440.jpg` |
| U8 | Nombre de usuario truncado en la barra lateral («Administrador IN…») | `AppLayout` | captura `app_inicio_1440.jpg` |
| U9 | La página 404 de la intranet no tiene `<h1>` | `NotFoundPage` | revisión: `h1=0` |

### Web pública (`web/`)
| # | Problema | Dónde | Evidencia |
|---|---|---|---|
| W1 | Métricas del hero desalineadas: «5» y «RNP» arriba, «3+» y «17+» centrados | `index.php` (`.metrica`) | captura `web_inicio_1440.jpg` |
| W2 | Texto menor de 12 px (9 elementos en Inicio, 4 en Nosotros y Servicios) | Varias | revisión: `texto<12px` |
| W3 | Zonas táctiles pequeñas en móvil (8 en Inicio) | `index.php` | revisión: `targets<32px=8` |

**Lo que ya funciona bien:**
- `lang` definido en todas las páginas;
- todas las imágenes tienen `alt`;
- enlace «Saltar al contenido»;
- menú móvil con `aria-label`, `aria-expanded` y `aria-controls`;
- sin desbordes horizontales;
- 0 errores de consola.

Nota: el aviso de «5 botones sin nombre» en la web móvil era un falso positivo. Son los enlaces del menú, ocultos hasta que se abre.

---

## 4. Plan de arreglo priorizado (10 primeros pasos)

1. **Hacer ejecutable `test:cms:web`** (A2): instalar PHP o usar el contenedor como alternativa, y documentarlo.
2. **`npm audit fix` sin `--force`** en la raíz y en `frontend/` (M4 `concurrently`, M1 `react-router`). Después, correr build, `test:e2e` y `test:cms`.
3. **Migrar `zod` a la versión 4** en el backend y el frontend, junto con `zod-to-openapi@8` (A1), en una rama aparte y con todos los tests.
4. **Añadir una Content-Security-Policy** a la intranet en `deploy/Caddyfile` (M2).
5. **Corregir el cierre del seed** (M3) para que `db:seed` y `db:reset` terminen al instante.
6. **Exponer PostgreSQL solo en localhost** y sacar la contraseña del compose (B2). Añadir `engines` y `.nvmrc` (B3).
7. **Rediseño responsive de las tablas**: convertirlas en tarjetas en móvil, empezando por Clientes, Proyectos y Cobranzas (U1).
8. **Pestañas del proyecto** con scroll visible o menú desplegable en móvil (U2), y **zonas táctiles de 40 px como mínimo** (U6, W3).
9. **Sistema tipográfico y de contraste**: mínimo 12–13 px y contraste AA en el login y la barra lateral (U5, U7, W2). Alinear las tarjetas KPI y las métricas del hero (U3, W1).
10. **Optimizar bundles**: cargar los gráficos solo cuando se necesiten y revisar los íconos incluidos (B1). Añadir `<h1>` a la página 404 (U9).
