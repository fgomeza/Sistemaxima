# Sistemaxima

Aplicación web administrativa de **Innovaxima S.A.** (marca comercial *Limpieza Máxima*), una empresa costarricense de limpieza industrial.

Va a ser el sistema de registro de la empresa, que hoy funciona con un grupo de WhatsApp, archivos de Excel y la memoria de cada uno. Cubre ventas (cotizaciones), operaciones (trabajos y cuadrillas), finanzas (gastos, cobros, préstamos, IVA), personal (horas, capacitaciones y, después, planilla), legal y activos.

## Estado

**MVP en construcción**: Fase 0 (cimientos) y Fase 1 (trabajos, horas y reporte de planilla informativo) del [roadmap](docs/roadmap.md). Los supuestos tomados están en [preguntas-y-supuestos](docs/preguntas-y-supuestos.md); los de la Ronda 7 son del código.

Stack: Next.js 16 + React 19 + Neon (Postgres, Auth, Data API) + Tailwind. Ver [ADR 0001](docs/adr/0001-stack.md) y [ADR 0003](docs/adr/0003-neon.md): Supabase sigue disponible detrás de `DB_PROVIDER`.

## Cómo correrlo en local

Requiere Node ≥ 24. No hace falta Docker: la app local usa la rama `dev` de Neon, con datos ficticios.

```bash
npm install
./scripts/setup-neon.sh   # la primera vez: escribe .env.local para la rama dev
npm run dev               # http://localhost:3000, con el distintivo DEV
```

- Para entrar, usa tu correo o uno del seed (`supabase/seed/logins.json`). En `dev` el código llega desde el remitente compartido de Neon.
- El asistente se puede volver a correr: guarda una copia de `.env.local` antes de cambiarlo y salta lo que ya está hecho.
- `npm run check`: lint + tipos + tests. `npm run db:test` (tests de RLS con pgTAP) y `npm run test:e2e` (Playwright) crean cada uno su propia rama desechable desde `dev`, la prueban y la borran.
- `npm run db:migrate` aplica las migraciones nuevas a `dev`. Los deploys las aplican solos (ver Publicar).
- `npm run db:branch` crea, configura y borra ramas desechables. `npm run db:seed` carga el seed ficticio en una rama vacía.

### Con Supabase (respaldo)

Para volver a Supabase, pon `DB_PROVIDER=supabase` y las variables de Supabase (`.env.example`).

- **Local, con Docker**: `npm run db:start` levanta Supabase y escribe `.env.local`; `npm run db:reset` aplica las migraciones y el seed. El código de entrada llega a Mailpit: http://127.0.0.1:54324. Tests: `npm run db:test:supabase` y `npm run test:e2e:supabase`.
- **En la nube**: `./scripts/setup-supabase-cloud.sh`.
- `npm run db:types` regenera `src/server/database.types.ts` desde Supabase local después de cambiar migraciones.
- En Supabase las migraciones no se aplican solas: las aplica Fran.

## Publicar en Netlify

`netlify.toml` ya está listo. Cada deploy:

1. corre `npm run check`;
2. migra su rama de Neon: `production` en `main`, `dev` en previews y deploys de ramas;
3. agrega su propia dirección a los dominios de confianza de esa rama (Neon Auth rechaza el inicio de sesión desde otras);
4. construye.

Las variables de Neon por contexto (URLs, secretos, llave de la API) las pone `./scripts/setup-neon.sh`; `NEXT_PUBLIC_SITE_URL` va en Netlify con la URL del sitio. Las migraciones van en dos pasos (primero agregar, después quitar), porque production sigue sirviendo el código viejo mientras corre el build.

Los datos reales se copiaron de Supabase a Neon una sola vez, el 18 dic 2026, con `npm run db:copy` (ADR 0003, fase 6).

## Instalar en el teléfono

La app se instala como un ícono más y se abre sin la barra del navegador.

- **Android (Chrome):** menú ⋮ → *Instalar app* (o *Agregar a la pantalla principal*).
- **iPhone/iPad (Safari):** botón Compartir → *Agregar a inicio*.

Instalada, se actualiza sola: revisa si hay versión nueva cada vez que pasa a segundo plano o vuelve, y la aplica al pasar a segundo plano estando en Inicio (al volver ya está nueva) o al navegar a Inicio. Nunca al abrirla, para que abra rápido, y nunca a medio formulario. El ícono sale de `public/LimpiezaMaximaLogo-small.png`; para que se vea nítido, reemplázalo por una versión de al menos 512 px y ajusta la proporción en `src/lib/app-icon.tsx`.

## Qué hay

| Pantalla | Para qué |
|---|---|
| Inicio | Trabajos de la semana, horas de hoy y accesos rápidos |
| Horas | Registrar entrada y salida de la cuadrilla desde el teléfono, con jornada, extras y feriados al instante |
| Trabajos | Trabajos con cliente, cuadrilla, horas y costo de mano de obra (ordinaria, extra, feriado, cargas) |
| Planilla | Reporte informativo por período y persona: salario, extras, feriados, cargas, aguinaldo del período y acumulado; exporta a Excel y CSV. **Calculadora de jornada**: clasifica un turno y calcula su pago, con el resumen para mandarle al trabajador |
| Cotizaciones | Cotizaciones con número CT-AA-NN, líneas y totales con IVA; "Aceptar y crear trabajo" (S-010, primera parte) |
| Clientes, Personas, Empresa | Datos base; contrataciones por persona; dar acceso de socio (la persona entra con un código a su correo) |
| Configuración | Feriados, tasas de cargas y parámetros de jornada, todos con fecha; y Mis preferencias (formato de hora de 12 o 24 h, de cada usuario) |

## Código

```
src/domain/     lógica pura (planilla, jornadas, aguinaldo, cargas) con tests
src/server/     acceso a la base (RLS) por Neon o Supabase, acciones del servidor, esquemas Zod
src/app/        pantallas (Next.js App Router)
supabase/       migraciones (las dos bases), seed ficticio, tests de RLS
scripts/db/     migrar, ramas de Neon, seed, tests en ramas desechables, copia desde Supabase
tests/, e2e/    Vitest y Playwright
```

## Documentación

| Documento | Para qué |
|---|---|
| [docs/vision.md](docs/vision.md) | Problema, usuarios, principios y lo que **no** se va a hacer |
| [docs/GLOSARIO.md](docs/GLOSARIO.md) | Lenguaje del negocio que usan la app y el código |
| [docs/requisitos-reunion.md](docs/requisitos-reunion.md) | Lo que pidieron los socios en la reunión, comparado con el handoff |
| [docs/preguntas-y-supuestos.md](docs/preguntas-y-supuestos.md) | **Preguntas abiertas y los supuestos tomados mientras tanto. Empezar por aquí al revisar.** |
| [docs/roadmap.md](docs/roadmap.md) | Orden de construcción propuesto |
| [docs/modulos/](docs/modulos/) | Ideas por módulo: planilla y horas, recordatorios, clientes y contratos, costos por trabajo, reportes de servicio |
| [docs/reglas-de-negocio/legislacion-laboral-cr.md](docs/reglas-de-negocio/legislacion-laboral-cr.md) | Reglas laborales de Costa Rica que tiene que validar la contadora |
| [docs/adr/](docs/adr/) | Decisiones de arquitectura |
| [docs/fuentes/](docs/fuentes/) | Fuentes originales: el handoff de diseño y la transcripción de la reunión |
| [AGENTS.md](AGENTS.md) | Reglas para agentes de código |

La **fuente de verdad del modelo de datos, las reglas y las pantallas** es [docs/fuentes/HANDOFF.html](docs/fuentes/HANDOFF.html). Los documentos de `docs/` lo resumen y le agregan lo nuevo, pero no lo copian.
