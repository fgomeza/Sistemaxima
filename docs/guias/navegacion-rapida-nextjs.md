# Navegación rápida en apps React + Next.js (App Router)

Cómo se logró que cambiar de pantalla en Sistemaxima sea instantáneo, y cómo repetirlo en otro repo con la misma arquitectura (Next.js App Router + React + TanStack Query + Supabase). La referencia que ya funcionaba así es Catalogo (`~/repos/Catalogo`).

## El síntoma

Al tocar un enlace, la pantalla tarda 1–2 s en cambiar, **incluso si ya se visitó**. No son los datos: es que Next.js le vuelve a pedir la página al servidor en cada clic.

## Cómo navega Next.js (lo que hay que entender)

- En cada navegación, el navegador necesita el *RSC payload* de la página nueva. Si no lo tiene en memoria, lo pide al servidor: pasa por el proxy/middleware y se renderiza. En Netlify eso es una función, y con Supabase suma varias idas y vueltas.
- El **caché del enrutador** guarda esos payloads en memoria. Cuánto tiempo los guarda depende de `experimental.staleTimes` en `next.config`:
  - `static`: páginas estáticas o precargadas completas. 5 min por defecto.
  - `dynamic`: todo lo demás. **0 s por defecto desde Next 15** (antes eran 30 s).
- La tabla "Automatic prefetch" de `node_modules/next/dist/docs/app/guides/prefetching.md` dice que una ruta con `loading.js` se precarga solo "hasta el primer `loading`", y que su TTL es `staleTimes.dynamic`.
- En `next dev` **no hay prefetch** y todas las rutas se comportan como dinámicas: lo único que guarda las pantallas visitadas es `staleTimes.dynamic`.
- En `next dev`, la página con la que se abrió el navegador (la hidratada) **no** queda en el caché aunque `staleTimes` esté puesto. Volver a ella cuesta una petición la primera vez. En producción sí queda. Es comportamiento de Next, no de la app.

## Los ingredientes, por orden de impacto

1. **`staleTimes`** en `next.config`. Es lo decisivo; Catalogo lo agregó justo al pasar a Next 15:
   ```ts
   experimental: { staleTimes: { dynamic: 600, static: 600 } },
   ```
   Es seguro cuando las páginas no traen datos (ver 3): lo que se guarda es solo el cascarón. Los datos viven en TanStack Query, que las mutaciones invalidan, y un deploy nuevo se aplica aparte (en Sistemaxima, `UpdateRoot`).
2. **Un layout que no lee cookies ni la sesión.** Si el layout llama `cookies()` (p. ej. para verificar al usuario), **todas** las rutas debajo quedan dinámicas y cada clic va al servidor. El acceso se controla en el proxy (sin sesión → `/login`) y en cada ruta `/api` (401/403). El cliente redirige según la respuesta.
3. **Pantallas en el cliente con TanStack Query.** Cada `page.tsx` solo exporta `metadata` y muestra un componente `'use client'`. Los datos llegan de una ruta `/api` por pantalla (una sola llamada a la función aunque la pantalla necesite varias consultas). El `QueryClient` vive tanto como la app (en Sistemaxima, uno por `AppShell`; en Catalogo, uno global), así que volver a una pantalla muestra sus datos al instante.
4. **`loading.tsx` y esqueletos.** Dan respuesta inmediata en la primera visita. Con `staleTimes` puesto no cuestan nada en las siguientes. Catalogo tiene uno por sección.
5. **Proxy liviano.** `supabase.auth.getClaims()` en lugar de `getUser()`: con llaves de firma asimétricas verifica el JWT localmente, sin ir a Supabase Auth en cada petición.
6. **Precarga de datos al pasar el cursor**, enfocar o tocar los enlaces del menú (`queryClient.prefetchQuery`), para que el primer clic ya encuentre los datos.
7. **Infraestructura:** la región de las funciones (Netlify) debe ser la misma que la de la base de datos (Supabase).

## Lista para otro repo

- [ ] `experimental.staleTimes: { dynamic: 600, static: 600 }` en `next.config`.
- [ ] El layout de las pantallas privadas no llama `cookies()`, `headers()` ni la sesión. Las páginas no reciben `params`/`searchParams` (usar `useParams`/`useSearchParams` en el cliente, dentro de `<Suspense>`).
- [ ] Rutas `[id]` con `generateStaticParams() { return []; }`.
- [ ] Datos con TanStack Query desde `/api`, que responde 401/403. El cliente redirige a `/login` o a la pantalla de "sin acceso".
- [ ] Mutaciones que invalidan las consultas (no `revalidatePath`, que fuerza otra ida al servidor).
- [ ] `loading.tsx` o esqueletos por sección.
- [ ] `getClaims()` en el proxy; en `/api`, responder 401 en vez de redirigir (un `fetch` seguiría la redirección y recibiría HTML).
- [ ] `next build` muestra las pantallas como `○` o `●`, no `ƒ`.
- [ ] Una prueba que lo demuestre (abajo).

## Cómo probarlo (TDD)

Las pruebas unitarias no ven el caché del enrutador: hace falta el navegador. En Sistemaxima, `npm run test:nav` (`playwright.nav.config.ts` + `e2e/navigation.spec.ts`):

- Levanta la app dos veces: `next dev` (como se desarrolla) y `next build && next start` (como sirve Netlify).
- No necesita base de datos: responde `/api/*` con datos de prueba (`page.route`). Sin las variables de Supabase, el proxy deja pasar todo.
- **Retrasa 1,5 s toda petición de RSC payload** (encabezado `rsc: 1` o parámetro `_rsc`). Así el resultado no depende de la velocidad de la máquina y cualquier ida al servidor se nota.
- Visita A → B → C y vuelve a una pantalla ya visitada. Exige:
  - ninguna petición para esa página;
  - que aparezca en < 500 ms.
- Se valida a sí misma: comprueba que sí ve peticiones de páginas antes de afirmar que no hubo ninguna.
- `tests/unit/static-shell.test.ts` es la guarda rápida, dentro de `npm run check`. Falla si:
  - el layout o una página leen datos de la petición;
  - `staleTimes` baja de 300 s.

Con `staleTimes.dynamic = 0`, la prueba en `dev` falla con "asked the server for /personas again". Con 600 pasa.

## Errores que ya cometimos

- **Quitar `staleTimes` porque "las páginas ya son estáticas".** En producción sí lo eran, pero en `next dev` (y detrás de `loading.tsx`) el TTL que aplica es `dynamic`, que vale 0. La navegación volvió a ir al servidor en cada clic. Por eso ahora hay una prueba.
- **Leer la sesión en el layout** (`requireFounder()` en `(app)/layout.tsx`): hacía dinámicas todas las pantallas.
- **Calcular "hoy" en el HTML prerenderizado:** quedaba la fecha del build. Se calcula con los datos del servidor o dentro de la frontera de `useSearchParams`, que se pinta en el navegador.

## Referencias

- [ADR 0002](../adr/0002-paginas-cliente-con-tanstack-query.md): la arquitectura de pantallas en el cliente.
- Catalogo: `next.config.js` (`staleTimes`, commit `7ea835d`), `app/admin/*/loading.tsx`, `lib/query-client.ts`, `hooks/admin/use-admin-*.ts`.
- Next.js: `node_modules/next/dist/docs/app/guides/prefetching.md` y `.../config/next-config-js/staleTimes.md`.
