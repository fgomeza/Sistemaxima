# Plan: selector de hora y formato de 12 o 24 horas

Decisiones: Q9.1–Q9.5 en [preguntas-y-supuestos](preguntas-y-supuestos.md#ronda-9-selector-de-hora-y-formato-de-12-o-24-horas). Diseño: [mockups/selector-de-hora.html](mockups/selector-de-hora.html), que es la referencia visual del campo.

Dos fases, con una parada después de cada una. La fase 1 cambia el selector en todas las pantallas, todavía solo en 24 h. La fase 2 agrega la preferencia de 12 h y la aplica al selector y a las horas que se muestran.

## Fase 1: el selector, en 24 h

**Hecha el 2026-12-16.** El componente es `src/components/ui/time-field.tsx`, con la ventana de la lista en `time-picker-dialog.tsx` y las reglas en `src/domain/time-of-day.ts`. Diferencias con lo planeado:

- El campo mide 126 px de ancho: es lo que cabe en las dos columnas de Registrar horas en un celular de 360 px.
- En una pantalla de menos de 520 px de alto (un celular acostado), las ruedas muestran 3 filas en vez de 5, para que la ventana quepa.
- Un `HH:MM` escrito o pegado en la casilla de la hora llena las dos casillas. Por eso `calculator-screen.test.tsx` y `e2e/mvp.spec.ts` no cambiaron.
- La revisión en el navegador se hizo sin Supabase, con `/api` simulado, igual que `npm run test:nav`. `npm run test:e2e` queda pendiente: necesita Supabase.

### Lógica pura: `src/domain/time-of-day.ts`

Sin DOM ni reloj propio; el reloj se pasa como parámetro.

- `parseTimeParts({ hour, minute, format, period })` → `{ ok: true, value: 'HH:MM' }`, `{ ok: true, value: null }` (las dos casillas vacías) o `{ ok: false, error }`. Los errores son los del mockup: "La hora va de 00 a 23.", "La hora va de 1 a 12.", "Los minutos van de 00 a 59.", "Elija AM o PM.". Minutos vacíos con hora escrita = `00`.
- `toTimeParts('HH:MM' | 'HH:MM:SS', format)` → `{ hour, minute, period }`, para llenar el campo al editar (Postgres devuelve `07:30:00`).
- `hourIsComplete(text, format)`: decide el salto a los minutos. Salta con dos dígitos, o con uno que no puede empezar otra hora: en 24 h, 3–9; en 12 h, 2–9.
- `nowTimeInCostaRica(now: Date)`: la hora actual al minuto en `America/Costa_Rica`, como `todayInCostaRica` en `dates.ts`, para que *Ahora* no dependa de la zona horaria del aparato.
- `wrapIndex(i, length)`: para las ruedas que dan la vuelta.

Tests en `tests/unit/time-of-day.test.ts`, uno por regla: cada error, `7` → salta, `1` y `2` → esperan, `24` → error, `12 AM` = `00:00`, `12 PM` = `12:00`, `07:30:00` → partes, `23:59` + 1 minuto en la rueda → `00`, y *Ahora* con una fecha fija a las 23:59 en Costa Rica.

### Componente: `src/components/ui/time-field.tsx` (`'use client'`)

Un solo componente para las siete horas de la app (AGENTS.md: un componente para la UI que se repite).

- La cuadrícula del mockup: hora | : | minutos | AM/PM (o espacio vacío en 24 h); debajo, *Ahora* (ancho de las dos casillas) y el botón de la lista (ancho de AM/PM, solo ícono `lucide-react`, con nombre accesible "Elegir de una lista"). Altura normal de los campos (`h-11`, como `Input`).
- Dos modos de uso, porque las pantallas guardan de dos formas:
  - **Formulario con acción del servidor** (Trabajos, Editar turno, Aceptar cotización, Parámetros): `name` y `defaultValue`. El componente escribe `HH:MM` en un `<input type="hidden" name=…>`, así las acciones y los esquemas Zod no cambian.
  - **Estado en el cliente** (Registrar horas, Calculadora): `value` y `onChange('HH:MM' | null)`.
- Encaja en `Field`: recibe `id`, `aria-invalid` y `aria-describedby`. El `id` va en la casilla de la hora, así la etiqueta del campo ("Entrada") nombra la hora; los minutos se llaman "Entrada, minutos".
- Escritura: solo dígitos, salto automático, retroceso de minutos vacíos a la hora, `:` o `.` en la hora pasan a los minutos. Pegar `07:30` en la hora llena las dos casillas. Al salir del campo se completan los ceros (`7` → `07`, minutos vacíos → `00`).
- Errores en vivo para hora o minutos fuera de rango. Para que el formulario no se envíe con un error, la casilla con el error usa `setCustomValidity`, y la validación del navegador bloquea el envío (los formularios con acción del servidor). En Registrar horas y la Calculadora, el `onChange` entrega `null` mientras haya error, y Horas ya no guarda un turno sin entrada y salida válidas.
- La lista: una ventana propia de React (`role="dialog"`, `aria-modal`, no `<dialog>` nativo: jsdom no lo soporta), centrada y con el fondo oscurecido. En el celular ocupa casi toda la pantalla. Ruedas de hora y de minutos con `scroll-snap` que dan la vuelta, flechas ↑ ↓, clic en un número, *Ahora*, *Cancelar*, *Listo*, Esc y clic afuera = cancelar. Al cerrarla, el foco vuelve al botón.

Tests de componente en `tests/component/time-field.test.tsx`: escribir `7` y `30` da `07:30` en el campo oculto; el salto; el retroceso; un error bloquea `checkValidity()`; *Ahora* con el reloj falso; la lista empieza en la hora actual si el campo está vacío y en el valor si no; *Cancelar* no cambia nada y *Listo* sí; editar muestra el valor guardado.

### Pantallas

Se cambia cada `<Input type="time">` por `TimeField`:

| Pantalla | Archivo | Modo |
|---|---|---|
| Registrar horas | `horas/hours-form.tsx` | estado; *Descanso* pasa a su propia fila (Q9.3) |
| Editar turno | `horas/[id]/edit-entry-form.tsx` | formulario |
| Trabajos | `trabajos/job-form.tsx` | formulario; sigue siendo opcional (se borra vaciando las casillas) |
| Calculadora de jornada | `planilla/calculadora/calculator-screen.tsx` | estado |
| Aceptar cotización | `cotizaciones/[id]/accept-quote.tsx` | formulario |
| Parámetros de jornada (×2) | `configuracion/parametros/settings-form.tsx` | formulario |

Registrar horas sigue proponiendo la entrada con la hora de inicio del trabajo (Q9.2).

Tests que cambian: `calculator-screen.test.tsx` escribe en las casillas en vez de `fireEvent.change` sobre un `type="time"`. `e2e/mvp.spec.ts` llena "Entrada" y "Salida" escribiendo `2000` y `0400`.

### Verificación de la fase 1

- `npm run check` y `npm run build`.
- Revisión en el navegador (build de producción en el puerto 3123, contra Supabase local, con permiso para levantarlo) a 360 px, celular horizontal, tableta y computadora, en las siete pantallas: nada se sale de la pantalla, las alineaciones medidas como en el mockup, la lista al centro, sin errores en la consola.

## Fase 2: preferencia de 12 o 24 horas

**Hecha el 2026-12-16, sin correr Supabase** (Francisco pidió no levantarlo). Diferencias con lo planeado:

- Los tipos de `user_settings` se agregaron a mano en `src/server/database.types.ts`. Al correr `npm run db:types` puede cambiar el formato del archivo; el contenido de la tabla debe quedar igual.
- `supabase/tests/user_settings.test.sql` está escrito pero no se ha corrido.
- La acción `saveUserSettings` pide sesión de socio (`requireFounder`), como todas las acciones, porque hoy solo los socios entran a la app. La RLS ya deja a cualquier usuario con sesión guardar su propia fila; cuando entren los trabajadores (fase 7) basta con cambiar esa verificación.
- En 12 h, "Elija AM o PM." aparece al salir del campo o al intentar guardar, no mientras se escribe. Escribir `a` o `p` en una casilla elige AM o PM, y pegar `19:30` lo pasa a `7:30 PM`.
- Registrar horas ahora es un `<form>`: *Guardar turnos* lo envía y el navegador no deja guardar con una hora sin terminar.
- `JobList` (`src/components/jobs/job-list.tsx`) pasó a `'use client'`, porque ahora lee el formato del usuario.
- La tarjeta de Configuración pasó a dos columnas, para que las cuatro tarjetas queden parejas.
- La revisión en el navegador se hizo con `/api` simulado, en los dos formatos y en celular, celular acostado, tablet y escritorio.

**Pendiente para Francisco:** `npm run db:reset`, `npm run db:types`, `npm run db:test`, `npm run test:e2e` y aplicar la migración `20261216000200_user_settings.sql` al proyecto remoto.

### Datos

Migración `supabase/migrations/20261216000200_user_settings.sql` (después de la de cotizaciones, que todavía no está en un commit):

- Tabla `user_settings`: `id`, `auth_user_id uuid not null unique references auth.users on delete cascade`, `time_format text not null default '24h' check (time_format in ('24h', '12h'))`, `created_at`, `updated_at` con su trigger.
- RLS: cada usuario lee, crea y cambia **solo su fila** (`auth_user_id = auth.uid()`), sea socio o, en la fase 7, trabajador (Q9.4: es una preferencia personal, no un dato de la empresa). No hay `delete`. `grant select, insert, update … to authenticated`, nada a `anon`.
- Sin fila = 24 h. La fila se crea la primera vez que alguien guarda la preferencia (`upsert` por `auth_user_id`).
- Test pgTAP en `supabase/tests/user_settings.test.sql`: un socio no ve ni cambia la fila de otro; `anon` no ve nada; el `check` rechaza otro valor.
- `npm run db:types` regenera `database.types.ts`.

### Pantalla: Configuración → Mis preferencias

- Nueva tarjeta en `/configuracion`: **Mis preferencias**, "Formato de hora. Solo cambia lo que usted ve." Ruta `/configuracion/preferencias`, con su `page.tsx` estático, `preferences-screen.tsx` y `GET /api/configuracion/preferencias` (ADR 0002).
- Un control de dos opciones, "24 horas (19:30)" y "12 horas (7:30 PM)", y *Guardar*. Acción `saveUserSettings` con Zod, que devuelve `ActionState` y refresca las consultas (así toda la app cambia de formato al guardar).

### El formato en la app

- `getSessionView` agrega `timeFormat`. Un hook `useTimeFormat()` lo lee de la consulta de sesión que el `AppShell` ya carga, con `'24h'` mientras llega.
- `TimeField` en 12 h: los botones AM y PM, ninguno elegido al principio y obligatorio para guardar (Q9.4); la lista con su rueda AM/PM.
- `formatTimeOfDay(time, format)` en `src/lib/format.ts`, con tests de los dos formatos. Lo usan todas las pantallas que muestran horas: Inicio, la lista de turnos, la lista y el detalle de trabajos, Planilla, la Calculadora (inicio y fin de jornada, y el resumen para el trabajador) y el historial de Parámetros.
- La exportación de planilla (`planilla/export/route.ts`) **no cambia**: siempre 24 h. Un test lo deja fijo.

### Verificación de la fase 2

`npm run check`, `npm run db:test`, `npm run build` y la misma revisión en el navegador, en los dos formatos, más guardar un turno en 12 h sin elegir AM/PM (debe pedirlo).

## Casos borde

- Campo opcional (hora de inicio de un trabajo): vaciar las dos casillas guarda sin hora.
- Turno que cruza la medianoche (20:00–04:00): el selector no cambia esa regla; sigue en `src/domain/payroll`.
- Valores guardados con segundos (`07:30:00`) y minutos que no son múltiplo de 5 (`07:33`): se muestran y se editan tal cual.
- Hora escrita y minutos vacíos: se guarda `HH:00`.
- 12 h: `12` con AM = `00:xx`; con PM = `12:xx`. Al editar en 12 h, AM o PM ya vienen elegidos según el valor guardado.
- *Ahora* a las 23:59 y las ruedas que pasan de 59 a 00: la rueda de la hora no avanza sola. Son ruedas independientes, igual que en el mockup.
- Teclado físico en la computadora: Tab pasa de la hora a los minutos, a AM/PM, a *Ahora* y a la lista.

## Lo que no cambia

Los esquemas Zod y las acciones del servidor (siguen recibiendo `HH:MM`), las columnas `time` de la base, el cálculo de jornadas y la exportación.
