# ADR 0002: Pantallas en el cliente con TanStack Query

- **Estado**: aceptado (implementado el 7 dic 2026)
- **Fecha**: 2026-12-06

## Contexto

Navegar de una pantalla a otra tardaba de 1 a 2 s. La app no era una SPA: cada pantalla de `src/app/(app)/` era un Server Component que leía la sesión, así que todas eran dinámicas. En cada clic, el navegador pedía la pantalla nueva a una función de Netlify, esa función la armaba consultando Supabase, y la pantalla no cambiaba hasta que llegaba la respuesta.

Causas encontradas:

1. No había `loading.tsx`. Sin Cache Components, Next.js no hace prefetch de las rutas dinámicas que no tienen uno, y tampoco tiene nada que mostrar mientras espera.
2. Unas 4 o 5 consultas a Supabase en serie por cada clic: `getUser()` en `src/proxy.ts`, otro `getUser()` en `getSession`, `is_founder`, la búsqueda en `people` y por último la consulta de la pantalla.
3. La latencia de la función de Netlify: arranque en frío y la distancia entre su región y la de Supabase.

Primero se hicieron mejoras rápidas (6 dic 2026): `loading.tsx`, `getClaims()` en lugar de `getUser()`, `is_founder` y `people` en paralelo, y `staleTimes`. Después Fran decidió pasar a pantallas en el cliente, como en Catalogo.

### Referencia: Catalogo

Catalogo (`~/repos/Catalogo`) se siente instantánea porque su layout de administración **no lee cookies**: las pantallas son estáticas y los datos llegan con TanStack Query desde rutas `/api/*` (`lib/query-client.ts`, `providers/query-provider.tsx`, `hooks/admin/use-admin-*.ts`, `app/api/*/route.ts`). Sin ese cambio en el layout, TanStack Query solo no habría quitado la ida al servidor en cada clic.

## Decisión

Las pantallas de `(app)` son cascarones estáticos que cargan sus datos en el navegador con TanStack Query.

### Arquitectura

- **Cascarón estático**: `src/app/(app)/layout.tsx` no lee cookies ni la sesión. Muestra `AppShell` (`src/components/layout/app-shell.tsx`), que crea el `QueryClient` (uno por montaje: al salir se borra todo lo guardado) y pinta el encabezado y el menú.
- **Quién entra**:
  - El proxy (`src/proxy.ts`) manda a `/login` a quien no tiene sesión; en `/api/*` responde 401 en lugar de redirigir.
  - Cada ruta `/api` responde 401 sin sesión y 403 a quien no es socio (`apiRoute` en `src/server/api.ts`).
  - El cliente (`apiGet` en `src/lib/api-client.ts`) manda a `/login` con 401 y a `/sin-acceso` con 403.
  - Un usuario con sesión que no es socio podría ver como mucho el cascarón vacío (HTML y JS, que son públicos de todos modos). Los datos siguen protegidos por `/api`, `requireFounder` y RLS: los trabajadores no ven salarios ni finanzas.
- **Páginas**: cada `page.tsx` solo tiene `metadata` y muestra un componente `'use client'` de la pantalla (`*-screen.tsx`, al lado de la página). Las pantallas que leen `useSearchParams()` van dentro de `<Suspense>`. Las rutas `[id]` exportan `generateStaticParams() { return []; }`: se generan una vez en la primera visita y luego se sirven estáticas, porque el HTML es igual para todos los id. `tests/unit/static-shell.test.ts` impide que una página o el layout vuelvan a leer datos de la petición.
- **Lectura, una ruta por pantalla**: `src/app/api/<pantalla>/route.ts` → `src/server/views/*.ts`. Las vistas juntan las consultas de `src/server/queries/*` que antes hacía cada `page.tsx`. Así cada pantalla cuesta una sola llamada a la función (Horas necesita seis consultas). Los parámetros se validan con Zod y la respuesta lleva `Cache-Control: private, no-store`.
- **Hooks**: `src/hooks/queries.ts` define cada pantalla (llave + ruta) en `views` y la lee con `useView`. Los tipos salen de las vistas del servidor con `import type`. Cuando cambian los parámetros en la misma pantalla (fecha, filtro, búsqueda, período) se sigue mostrando el dato anterior mientras llega el nuevo. `QueryView` (`src/components/ui/query-view.tsx`) muestra el esqueleto, "no encontrado" o el error con "Reintentar".
- **Caché**: los datos se consideran frescos 5 min; al volver a la app (foco de la ventana) se recarga lo que está en pantalla, que es como un socio ve los cambios del otro. El menú carga los datos de cada sección al pasar el cursor, enfocar o tocar el enlace (`usePrefetchSection`).
- **Escritura**: se mantienen las Server Actions con `ActionState` y Zod. Ya no llaman `revalidatePath` ni `redirect`: devuelven `{ status: 'ok', id? }`. En el cliente, `useFormAction` (formularios, con `useActionState`) y `useAction` (botones) invalidan todas las consultas tras un éxito y luego, si hace falta, navegan (p. ej. al trabajo recién creado). Invalidar todo es simple y nunca deja datos viejos; con dos socios y pocos datos no cuesta nada.
- **"Hoy" en el cliente**: lo que se prerenderiza no puede calcular la fecha (quedaría la del build). Por eso Inicio usa la fecha que manda el servidor y las demás la calculan solo dentro de los datos o de la frontera de `useSearchParams`, que se pinta en el navegador.
- **Sin cambios**: `/login`, `/sin-acceso`, `/auth/confirm`, la exportación de planilla (`/planilla/export`), la lógica de `src/domain/` y `UpdateRoot`.
- **`staleTimes` se queda** (`{ dynamic: 600, static: 600 }`, como Catalogo). Quitarlo fue un error: en `next dev` y detrás de `loading.tsx` el TTL del caché del enrutador es `staleTimes.dynamic`, que vale 0 por defecto desde Next 15, y cada clic volvía a ir al servidor. Lo prueba `npm run test:nav` y lo vigila `tests/unit/static-shell.test.ts`. Explicación completa: [fast navigation in Next.js](../guides/fast-navigation-nextjs.md) (en inglés).

## Consecuencias

- Cambiar de pantalla no va al servidor: la página ya está precargada y los datos salen del caché o, la primera vez, de una sola llamada a `/api` mientras se ve el esqueleto.
- Una pantalla nueva necesita cuatro piezas: la vista en `src/server/views/`, la ruta en `src/app/api/`, la entrada en `views` (`src/hooks/queries.ts`) y la pantalla `'use client'`. Ver AGENTS.md.
- Dependencia nueva: `@tanstack/react-query`.
- **Precarga al abrir la app** (`usePreloadSections`, `src/hooks/queries.ts`, llamada desde `AppShell`): en un momento ocioso pide la página completa de cada sección (`router.prefetch(href, { kind: 'full' })`) y lo repite al volver la app al primer plano, sin repetir lo que sigue fresco. Así cambiar de pantalla nunca va al servidor, ni siquiera la primera vez, aunque el enlace no esté visible (en el teléfono, el panel "Más"). Los datos no se precargan: cada pantalla pide los suyos al visitarla, con su esqueleto, o antes, al pasar el cursor, enfocar o tocar su enlace (`usePrefetchSection`). Los enlaces del menú usan `prefetch={true}`, como Catalogo. La lista de secciones vive en `src/lib/sections.ts`, compartida por el menú y la precarga. En `next dev` el enrutador no precarga páginas. Lo prueban `tests/component/preload-sections.test.tsx` y `e2e/navigation.spec.ts` (primera visita, escritorio y teléfono, proyecto `prod`).
- Pruebas nuevas: `tests/unit/api-route.test.ts` (401/403/400/404), `tests/unit/api-client.test.ts` (redirecciones), `tests/unit/static-shell.test.ts`, `tests/component/jobs-screen.test.tsx` y `e2e/navigation.spec.ts` (`npm run test:nav`: volver a una pantalla visitada no va al servidor, en `next dev` y en producción). Las pruebas de componentes que usan datos se envuelven con `tests/component/query-wrapper.tsx`.
- Pendiente de Fran:
  - Confirmar que la región de las funciones de Netlify sea la misma que la del proyecto de Supabase; la primera visita a cada pantalla todavía depende de esa latencia.
  - Confirmar que el proyecto use llaves de firma asimétricas, para que `getClaims()` no llame a Supabase Auth.
