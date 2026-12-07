# ADR 0002: Pantallas en el cliente con TanStack Query

- **Estado**: propuesto (Fran decidió hacerlo después de las mejoras rápidas del 6 dic 2026)
- **Fecha**: 2026-12-06

## Contexto

Navegar de una pantalla a otra tardaba de 1 a 2 s. La app no es una SPA: cada pantalla de `src/app/(app)/` es un Server Component que lee la sesión, así que todas son dinámicas. En cada clic, el navegador pide la pantalla nueva a una función de Netlify, esa función la arma consultando Supabase, y la pantalla no cambia hasta que llega la respuesta.

Causas encontradas:

1. No había `loading.tsx`. Sin Cache Components, Next.js no hace prefetch de las rutas dinámicas que no tienen uno, y tampoco tiene nada que mostrar mientras espera.
2. Unas 4 o 5 consultas a Supabase en serie por cada clic: `getUser()` en `src/proxy.ts`, otro `getUser()` en `getSession`, `is_founder`, la búsqueda en `people` y por último la consulta de la pantalla.
3. La latencia de la función de Netlify: arranque en frío y la distancia entre su región y la de Supabase.

### Mejoras rápidas ya hechas (6 dic 2026)

- `src/app/(app)/loading.tsx`: esqueleto inmediato al hacer clic y prefetch del layout.
- `getClaims()` en lugar de `getUser()` en el proxy y en `getSession`: verifica el JWT localmente si el proyecto usa llaves de firma asimétricas.
- `is_founder` y `people` se consultan en paralelo.
- `experimental.staleTimes.dynamic = 300` en `next.config.ts`: las pantallas ya visitadas se reabren sin ir al servidor durante 5 min. Las Server Actions llaman `revalidatePath`, que vacía ese caché.
- Pendiente de Fran: confirmar que la región de las funciones de Netlify sea la misma que la del proyecto de Supabase.

> Antes de empezar esta migración, anotar aquí los tiempos de navegación medidos con las mejoras rápidas en producción. Si ya se sienten instantáneos, reconsiderar si vale la pena.

### Referencia: Catalogo

Catalogo tampoco es una SPA pura. Es Next.js en Netlify, pero sus pantallas de administración son `'use client'` y leen los datos con TanStack Query desde rutas `/api/*`. Archivos de referencia en `~/repos/Catalogo`:

- `lib/query-client.ts`: `staleTime` de 5 min, `gcTime` de 10 min, `refetchOnWindowFocus: false`.
- `providers/query-provider.tsx`, `app/admin/providers.tsx`.
- `hooks/admin/use-admin-*.ts`: un hook por recurso, con `queryKey` compartidas y `usePrefetch*`.
- `app/api/*/route.ts`: autenticación y consulta en el servidor.
- `app/admin/*/loading.tsx` y `staleTimes: { dynamic: 600, static: 600 }`.

## Decisión

Pasar las pantallas de `(app)` al cliente, con TanStack Query como caché de datos, siguiendo el modelo de Catalogo.

### Arquitectura objetivo

- **Layout**: `src/app/(app)/layout.tsx` sigue siendo de servidor. Llama `requireFounder()` (redirige a `/login` o `/sin-acceso`) y envuelve todo en un `QueryClientProvider` (`src/components/query-provider.tsx`, `'use client'`).
- **Pantallas**: cada `page.tsx` queda como un envoltorio mínimo de servidor (metadata y parámetros) que muestra un componente `'use client'` de la pantalla. Así se mantiene `export const metadata`.
- **Lectura**: hooks en `src/hooks/` (`useJobs`, `useTimeEntries`, `usePeople`, `useClients`, `usePayrollReport`…) con las llaves definidas en un solo lugar (`src/hooks/query-keys.ts`). Cada hook llama una ruta `src/app/api/<recurso>/route.ts`.
- **Rutas API**: reutilizan las funciones de `src/server/queries/*` sin cambios (siguen con `server-only`, el cliente con RLS y `requireFounder`). Los parámetros se validan con Zod. Responden 401/403 sin sesión o si no es socio. Nunca usan `createAdminClient()` para leer datos de negocio (en Catalogo sí se usa; aquí no).
- **Escritura**: se mantienen las Server Actions de `src/server/actions/*` con su `ActionState` y su validación Zod. Se llaman desde `useMutation`, y al terminar bien se hace `queryClient.invalidateQueries` de las llaves afectadas en lugar de depender de `revalidatePath`. Los formularios pueden seguir con `useActionState` y luego invalidar las llaves en un efecto del estado de éxito; se elige una forma en la fase 1 y se usa en todo.
- **Prefetch**: `queryClient.prefetchQuery` en `onMouseEnter`/`onFocus` de los enlaces del menú y de las listas (como `usePrefetchOrders` en Catalogo).
- **Lógica de negocio**: sigue en `src/domain/` sin I/O. La usan el cliente (vista previa de jornada) y el servidor.
- **Export de planilla** (`/planilla/export`) sigue siendo una ruta de servidor.

### Migración por fases

Cada fase se puede desplegar sola; las pantallas de servidor y de cliente conviven.

1. **Infraestructura**: agregar `@tanstack/react-query`, el `QueryClient`, el provider, `query-keys.ts`, el patrón de ruta API con Zod y respuestas de error, y una pantalla piloto (Trabajos, S-014) con sus pruebas.
2. **Listas**: Inicio, Horas, Clientes, Personas.
3. **Detalles y formularios**: `trabajos/[id]` (cuadrilla), `horas/[id]`, `personas/[id]` (contrataciones, acceso), `clientes/[id]`, las pantallas `nuevo`/`nueva` y Empresa.
4. **Planilla y Configuración**: reporte de planilla, parámetros, feriados, cargas.
5. **Limpieza**: quitar `staleTimes` si ya no aporta, quitar los `revalidatePath` que ya no sirvan y actualizar AGENTS.md.

## Consecuencias

- **AGENTS.md cambia**: las reglas sobre Server Actions + `useActionState`, la frontera cliente/servidor (`tests/unit/client-boundary.test.ts`) y dónde vive el acceso a datos (ahora también `src/app/api/`).
- **Dependencia nueva**: `@tanstack/react-query`.
- **Pruebas**: las de componentes necesitan un `QueryClientProvider` de prueba. Cada ruta API necesita una prueba de "sin sesión → 401" y "trabajador → 403".
- **Seguridad**: igual que hoy. RLS y `requireFounder` corren en cada ruta API; un trabajador no ve salarios ni finanzas porque la API devuelve solo lo que RLS permite.
- **Datos viejos**: con `staleTime` de unos minutos, los cambios del otro socio aparecen al vencer el caché o al recargar, igual que con `staleTimes` hoy.
- **Primera visita**: sigue costando una ida al servidor (la ruta API). La mejora es que la pantalla aparece al instante con su esqueleto y las visitas siguientes salen del caché.
- **Actualización de la app instalada**: `UpdateRoot` recarga al navegar a Inicio; hay que comprobar que siga funcionando con navegación del lado del cliente.
- **Criterio de éxito**: cambiar entre pantallas ya visitadas en menos de 100 ms; en la primera visita, el esqueleto aparece de inmediato.
