# ADR 0001: Stack y convenciones técnicas

- **Estado**: propuesto (el stack base ya está decidido por Fran; los detalles están por confirmar)
- **Fecha**: 2026-12-05
- **Actualizado por**: [ADR 0002](0002-paginas-cliente-con-tanstack-query.md). Las pantallas de los socios ya no son Server Components: son cascarones estáticos con TanStack Query. Las filas "Datos en el cliente" y "Formularios" de abajo describen la versión anterior.

## Contexto

En el handoff (§3), Fran fijó React + Next.js + Supabase (Postgres, Auth, Storage), una sola app sin herramientas externas de BI y un costo de unos $0–25 al mes. Fran ya tiene dos apps con ese stack: **Aprende** y **Catalogo**. Conviene reutilizar sus patrones para no tener que aprender todo de nuevo.

| | Aprende | Catalogo |
|---|---|---|
| Next.js | 16, App Router, `src/`, `src/proxy.ts` | 15, App Router, `app/` en la raíz, `middleware.ts` |
| UI | CSS propio | Tailwind + shadcn/ui + lucide |
| Supabase | Solo desde el servidor, con la llave secreta; RLS sin políticas | `@supabase/ssr` con cookies, Auth por correo, RLS por `business_id` (29 migraciones, muchas para corregir RLS) |
| Tests | Vitest + Testing Library + Playwright + axe; `npm run check` | No tiene |
| Deploy | Netlify | Netlify |

## Decisión (propuesta)

| Tema | Elección | Origen |
|---|---|---|
| Framework | Next.js 16, App Router, carpeta `src/`, `src/proxy.ts` | Aprende |
| Lenguaje | TypeScript estricto, Zod en cada entrada | Aprende / handoff §3 |
| UI | Tailwind + shadcn/ui + lucide-react. Formularios con react-hook-form + Zod. **Primero el teléfono.** | Catalogo (lo más rápido para pantallas administrativas con tablas y formularios) |
| Datos en el cliente | Server Components y Server Actions primero. TanStack Query solo si hace falta. | — |
| Auth | Supabase Auth con `@supabase/ssr`. Cada login corresponde a una persona (AR-004). Rol en `people` o en una tabla `user_roles`. | Catalogo |
| Acceso a datos | Solo desde `src/server/` (`import 'server-only'`), con la sesión del usuario para que se apliquen las RLS. La service role solo en tareas programadas. | Aprende + Catalogo |
| RLS | Activo desde la primera migración, con políticas por rol (`founder`, `worker`) y diseñado para que el trabajador vea lo suyo más adelante (AR-007). Se prueban las políticas: una sesión de trabajador y una sin sesión no ven nada que no deban. | handoff; aprendido de los arreglos en Catalogo |
| Lógica de negocio | Funciones puras en `src/domain/` (planilla, jornadas, estimaciones, IVA), con tests de Vitest que llevan el ID de la regla | Aprende |
| Derivados | Vistas de Postgres para totales y saldos (no se guardan) | handoff §3 |
| Migraciones | Supabase CLI en local; `supabase/migrations/`; Fran aplica al remoto | handoff §3 |
| Tipos | `supabase gen types` → `src/server/database.types.ts` | Aprende |
| Tests | Vitest (unidad y componentes), Playwright (flujos y RLS) | Aprende |
| PDF de cotizaciones | Se genera en el servidor cuando se pide (p. ej. `@react-pdf/renderer`) y no se guarda | AR-005 |
| Tareas programadas | No hacen falta en el MVP (los recordatorios se calculan al abrir). Después: pg_cron + Edge Function, o Netlify Scheduled Functions. | — |
| Correo | Después: Resend (plan gratuito) | — |
| Hosting | **Netlify** con `@netlify/plugin-nextjs`, como los otros dos repos. Es pregunta abierta en el handoff §9. | Aprende / Catalogo |
| Herramientas | npm, Node ≥ 24, ESLint 9, Prettier, `npm run check` = lint + typecheck + test | Aprende |
| Idioma | UI y valores guardados en español; tablas y columnas en inglés `snake_case`; código y commits en inglés; docs en español | handoff §3 |

## Estructura de carpetas (propuesta)

```
src/
  app/            rutas (grupo (app) protegido; login)
  components/     ui/ (shadcn) y componentes por área
  domain/         lógica pura: payroll/, pricing/, vat/, loans/
  server/         acceso a Supabase, server actions, sesión, database.types.ts
  lib/            utilidades (formato de moneda CRC/USD, fechas en zona America/Costa_Rica)
supabase/
  migrations/
  seed/           solo datos ficticios (nada sensible): data.sql, auth.sql (logins locales), logins.json (Neon)
tests/            unit/, component/
e2e/              Playwright
docs/
```

## Notas de implementación (5 dic 2026)

- Se usó Next.js **16.5** con Turbopack y Tailwind 4. `cacheComponents` queda **apagado**: todas las pantallas leen la sesión del socio, así que no habría nada que prerenderizar y solo agregaría reglas de `Suspense`/`use cache`.
- En lugar de instalar shadcn/ui se escribieron pocos componentes propios con Tailwind y `class-variance-authority` (botón, campos, tarjeta). Los `select` son nativos, que funcionan mejor en el teléfono.
- Formularios con Server Actions + `useActionState` + Zod en el servidor (sin react-hook-form).
- Export a Excel con `exceljs` (su dependencia `uuid` tiene un aviso de `npm audit` que no aplica: no se le pasan buffers).
- El login usa un código de 6 dígitos o un enlace `token_hash` (funciona aunque se abra en otro dispositivo).

- **Instalable** (6 dic 2026), como Aprende: `manifest.ts` en modo `standalone` (deja visible la barra de estado del teléfono; sin botón de pantalla completa), íconos generados con `next/og` a partir del logo y actualización silenciosa con `/version.json` + `UpdateRoot`. Sin service worker: Chrome ya no lo pide para instalar, y la app no funciona sin conexión de todos modos.

- **Cuándo se actualiza la app instalada** (6 dic 2026): revisa `/version.json` al pasar a segundo plano y al volver; aplica la versión nueva solo al pasar a segundo plano estando en Inicio (recarga sin que se vea) o al navegar a Inicio. No recarga al volver (abriría más lento) ni en otras pantallas (se perdería lo que se está llenando). `deploymentId` de Next.js queda apagado porque recargaría en cualquier navegación.

## Consecuencias

- Se reutiliza lo que Fran ya sabe y la configuración de Netlify.
- shadcn/ui agrega dependencias, pero acelera mucho las tablas y los formularios.
- Las RLS por rol son más complejas que las de Catalogo (un solo dueño). Hay que probarlas desde el principio.
- Todas las fechas y horas en zona `America/Costa_Rica` (UTC−6, sin horario de verano). Las horas de entrada y salida se guardan como `time` local más la fecha del turno.
