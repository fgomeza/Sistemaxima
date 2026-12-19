# Preguntas y supuestos

Resultado de una sesión de *grilling* sin interlocutor. En vez de hacer cada pregunta y esperar la respuesta, se tomó un **supuesto** para cada una, así el diseño puede avanzar. **Todos los supuestos están pendientes de confirmar.**

## Cómo leer este documento

- Las preguntas forman un **árbol de decisiones** organizado en **rondas**. Una pregunta de la ronda N depende de las respuestas de rondas anteriores. Si se corrige un supuesto de la Ronda 1, hay que revisar las rondas siguientes.
- Cada pregunta está redactada para que **"sí" acepte el supuesto** (➡️).
- **Confirma** indica quién decide: Fran, la contadora, Mayu, María o Alex.
- Las referencias son:
  - minuto de la reunión (`03:46`), ver [requisitos-reunion](requisitos-reunion.md);
  - secciones del handoff (§3, §7, §9), reglas (DR-/AR-) y pantallas (S-) de [HANDOFF.html](fuentes/HANDOFF.html).
- Para responder, se escribe debajo de cada pregunta `**Respuesta:** …` y se cambia el estado a ✅.

Estados: ⏳ supuesto sin confirmar · ✅ confirmado · ✏️ corregido.

---

## Ronda 1: Raíz (alcance y prioridades)

❓ **Q1.1** - **¿La reunión es posterior al diseño del handoff?**: El handoff (5 dic 2026) cita una "reunión de socios de finales de octubre de 2026" con estos puntos: el cotizador no es confiable, no se sabe cuánto deja cada trabajo, las horas se registran mal y las extras no se cobran. La transcripción coincide en parte, pero agrega planilla, aguinaldo, recordatorios y calendario. Si es una reunión posterior, sus prioridades actualizan el roadmap. Si es la misma, el handoff ya la tomó en cuenta y decidió no priorizar la planilla.

➡️ Es **una reunión posterior** (o la misma, pero el handoff no recogió todo lo que se dijo). Por eso sus prioridades se usan para proponer un nuevo orden en [roadmap](roadmap.md).
*Confirma: Fran* · ⏳

---

❓ **Q1.2** - **¿Construir ya sobre el diseño hecho hasta abril de 2024?**: El handoff advierte que se leyeron 7 de unos 38 meses de chats y pregunta (§9) si conviene construir ya o leer más meses antes.

➡️ Sí, **construir ya** los cimientos y la Fase 1. Lo *confirmed* es estable, y lo que la reunión pide como urgente (horas y planilla) no depende de leer más chats. La lectura de chats sigue en paralelo y alimenta las fases siguientes.
*Confirma: Fran* · ⏳

---

❓ **Q1.3** - **¿El primer hito es "trabajos y horas + reporte de planilla" en vez del dashboard histórico?**: El handoff pone primero el dashboard histórico (Milestone 1). La reunión dice que lo más urgente es el registro de horas, el aguinaldo y el reporte (`01:48–02:18`). Por otro lado, la planilla completa es lo último del handoff.

➡️ Sí. El orden es: **cimientos → trabajos y horas con el reporte de planilla informativo → recordatorios básicos → cotizador y resultado por trabajo**. El dashboard histórico baja, porque necesita extraer datos fuera del repo y no quita dolor diario.
*Confirma: Fran (y los socios)* · ⏳

---

❓ **Q1.4** - **¿La app solo genera un reporte informativo de planilla, sin pagar a partir de él?**: Las opciones son:
- (a) un reporte que la contadora y Mayu usan como insumo;
- (b) la planilla completa, con boletas y montos que se pagan.

El handoff (§3) exige comparar con planillas reales de la CCSS antes de pagar desde el sistema.

➡️ Sí, la opción **(a)**: un reporte informativo con salario ordinario, extras, feriados, aguinaldo del mes y acumulado, y cargas. Los pagos se siguen registrando como gastos. La opción (b) llega cuando el reporte haya calzado varios meses con lo real.
*Confirma: Fran, Mayu* · ⏳

---

❓ **Q1.5** - **¿Los trabajadores no entran a la app en el MVP?**: La reunión habla de "usuarios" por trabajo (`01:09`). El handoff define el rol `worker` sin ningún acceso al inicio.

➡️ Sí. **Solo los socios** registran, desde la hoja firmada o en el sitio. Los trabajadores entran en la Fase 7 (AR-007). El esquema y las RLS se diseñan desde ya para que eso sea un cambio de permisos.
*Confirma: Fran* · ⏳

---

❓ **Q1.6** - **¿Los documentos de diseño van en español?**: El handoff está en inglés porque se escribió para un agente. Los socios que revisan hablan español.

➡️ Sí. Las docs van en **español**. El código, los identificadores, los commits y `AGENTS.md` van en inglés. El handoff se mantiene como está.
*Confirma: Fran* · ⏳

---

## Ronda 2: Planilla y horas (depende de Q1.3–Q1.5)

❓ **Q2.0** - **¿Se paga una vez al mes, el día 15?**: El handoff dice que se paga mensual el 15 desde finales de 2024. En la reunión se oye "dos veces al mes" (`03:22`), aunque puede referirse a otra cosa.

➡️ Sí. **El pago es mensual, el día 15.** El reporte permite elegir cualquier período (mes o quincena) por si cambia. `employments.pay_frequency` ya admite los dos.
*Confirma: Mayu* · ⏳

---

❓ **Q2.1** - **¿Un socio registra las horas a partir de la hoja firmada?**: Las opciones son:
- (a) un socio, desde la hoja en papel;
- (b) el líder de la cuadrilla, en el sitio;
- (c) cada trabajador.

➡️ Sí: **(a) o (b), siempre un socio** (Alex suele liderar). El registro se hace en el teléfono el mismo día o después, con la hoja en la mano. La hoja en papel firmada sigue siendo el respaldo legal.
*Confirma: Alex, Mayu* · ⏳

---

❓ **Q2.2** - **¿Se registra hora de entrada y de salida, y no solo el total de horas?**: La reunión lo pide (`01:27`). El handoff guarda solo `hours`. Sin las horas de entrada y salida no se puede saber si hubo horas nocturnas.

➡️ Sí. Se agregan **`start_time` y `end_time`**, y las horas se calculan. `hours` queda para días sin hora (p. ej. cargas históricas). Se agrega también un descanso opcional en minutos.
*Confirma: Fran* · ⏳

---

❓ **Q2.3** - **¿Un turno que pasa de medianoche pertenece a la fecha en que empezó?**: Los trabajos de campanas suelen ser de noche (p. ej. de 20:00 a 04:00).

➡️ Sí. **El turno se registra en la fecha de inicio**, y si `end_time < start_time` significa que termina al día siguiente. *Excepción por validar*: si cruza a un feriado, las horas después de medianoche se pagan dobles.

**Respuesta (Fran, 2026-12-15):** se mantiene que **cada fecha se paga según su tipo**: si el turno empieza en un feriado, solo las horas de ese día van dobles. Su hoja "Salarios Jornadas" doblaba el turno completo, pero eligió la regla de la app. Falta que lo valide la contadora.
*Confirma: Fran ✅, contadora* · ⏳

---

❓ **Q2.4** - **¿La jornada se clasifica por turno con la regla de las 3,5 h nocturnas?**: Las horas nocturnas son las de 19:00 a 5:00. Un turno mixto con 3,5 h nocturnas o más es nocturno, con un límite de 6 h. Es "la lógica de Arlis" (`01:32–01:48`).

➡️ Sí. **Se clasifica cada turno** como diurno (límite 8 h), mixto (7 h) o nocturno (6 h), según [legislacion-laboral-cr](reglas-de-negocio/legislacion-laboral-cr.md). Lo que pasa del límite son extras.

**Respuesta (Fran, 2026-12-15):** sí. Con **exactamente 3,5 h nocturnas** el turno es nocturno, y un turno **todo de noche** es nocturno aunque sea corto. Su hoja "Salarios Jornadas" decía mixta en esos dos casos, y se corrige la hoja, no la app.
*Confirma: Fran ✅, contadora* · ⏳

---

❓ **Q2.5** - **¿Las horas extra se cuentan contra el límite diario y no contra el semanal?**: Un trabajador por día que hace 10 h un día y 4 h otro: ¿tiene 2 h extra o ninguna?

➡️ Sí, **por día**. Es lo más simple y lo más favorable al trabajador. El reporte muestra además el total semanal, como advertencia si pasa de 48, 42 o 36 h.
*Confirma: contadora* · ⏳

---

❓ **Q2.6** - **¿Hay una tabla de feriados y los feriados de pago obligatorio trabajados se pagan dobles?**:

➡️ Sí. Se crea una tabla **`holidays`**, que se carga cada año. Las horas en un feriado de pago obligatorio valen 2 ×. Las extras en feriado quedan pendientes de validar (¿3 ×?). El domingo o día de descanso trabajado también se paga doble, si se confirma cuál es el día de descanso de cada trabajador.
*Confirma: contadora* · ⏳

---

❓ **Q2.7** - **¿No hay asalariados mensuales y todos ganan por día o por hora?**: En la reunión se oye "pago mensual con contratos" (`00:00`). El handoff solo tiene `daily_rate`. "Pago mensual" puede referirse a la frecuencia de pago, no a un salario fijo.

➡️ Sí. **Todos ganan por día o por hora** y "mensual" es la frecuencia de pago. Si algún socio está en planilla con salario fijo, se modela como una tarifa diaria equivalente o se agrega `monthly_salary`. Hay que confirmarlo.
*Confirma: Mayu* · ⏳

---

❓ **Q2.8** - **¿El aguinaldo acumulado cuenta desde el 1 de diciembre?**: La reunión dice "200 mil por mes, en el mes 3 dice 600" (`00:48–00:56`). Si el período es de diciembre a noviembre, el mes 3 es febrero.

➡️ Sí. **El período del aguinaldo va del 1 de diciembre al 30 de noviembre.** El reporte muestra el aguinaldo del mes (bruto / 12) y una columna con el acumulado del período.
*Confirma: Mayu, contadora* · ⏳

---

❓ **Q2.9** - **¿Las cargas se muestran con tasas de una tabla con fechas y separadas en patronal, obrera absorbida e INS?**: La empresa absorbe la parte obrera (DR-023). Eso puede explicar por qué la carga real (≈ patronal + obrera + INS) se acerca al 37 % del intermediario y no al 27 % que usan (handoff §2).

➡️ Sí. Se crea una tabla **`payroll_rates` con fechas** que carga la contadora. El reporte muestra cada parte. Además se calcula la **carga real %** del período, para calibrar `pricing_settings.labor_burden_pct` (§7 "Labour-burden calibration").
*Confirma: contadora, Fran* · ⏳

---

❓ **Q2.10** - **¿El reporte se ve en pantalla y se exporta a Excel o CSV?**: La contadora y Mayu trabajan con Excel. El handoff evita guardar archivos, pero exportar no es guardar.

➡️ Sí. **Se ve en pantalla y se exporta a Excel o CSV** cuando se pide, sin guardarlo. Si la contadora lo necesita, se puede agregar un PDF.
*Confirma: Mayu* · ⏳

---

❓ **Q2.11** - **¿Las vacaciones, incapacidades, boletas y liquidaciones quedan fuera de esta fase?**:

➡️ Sí. **Quedan fuera** hasta la planilla completa (Fase 8). Mientras tanto, una ausencia se anota en `notes` o como horas de reposición (`is_make_up`).
*Confirma: Fran* · ⏳

---

❓ **Q2.12** - **¿Las extras, las nocturnas y los feriados de un trabajo se muestran como costo, para poder cobrárselos al cliente?**: El handoff dice que se pagan pero no se cobran (§8).

➡️ Sí. En el resultado del trabajo (DR-026), la mano de obra **se separa en ordinaria, extra, nocturna y feriado**. En el cotizador, la estimación puede incluir horas extra o nocturnas previstas cuando el trabajo es de noche. Cobrárselo o no al cliente sigue siendo decisión de quien cotiza.
*Confirma: Alex* · ⏳

---

❓ **Q2.13** - **¿El "reporte de garantías de trabajo" de Arlis es el mismo reporte de planilla filtrado por persona?**: `02:09–02:18`: "un reporte para todos, pero sobre todo de Arlis, por el tema de garantías de trabajo".

➡️ Sí. Es el **mismo reporte, filtrado por persona y período**, que respalda que se le pagaron extras, nocturnas, feriados y aguinaldo según la ley.
*Confirma: Mayu* · ⏳

---

## Ronda 3: Clientes, contratos y calendario (depende de Q1.3)

❓ **Q3.1** - **¿Se posterga una tabla de contratos recurrentes y por ahora se usan trabajos `programado` generados desde la cotización?**: El handoff modela un contrato como una cotización aceptada con varios trabajos. §7 anticipa un concepto de contrato.

➡️ Sí. **Por ahora no hay tabla de contratos.** La acción "crear visitas" de S-010 recibe una frecuencia y una cantidad, y propone fechas. `service_contracts` llega cuando se lean los chats de 2024–2026 y se confirme el diseño.
*Confirma: Fran* · ⏳

---

❓ **Q3.2** - **¿La frecuencia propone fechas y el socio las confirma, sin crear visitas a ciegas?**:

➡️ Sí. La app **propone** las fechas (p. ej. trimestral: +3 meses) y el socio las ajusta antes de guardar. Una visita es un trabajo `programado` que se puede mover o cancelar.
*Confirma: María, Alex* · ⏳

---

❓ **Q3.3** - **¿Un calendario de trabajos es aceptable aunque el handoff rechazó el "calendario de citas"?**: Se rechazó porque no había una necesidad recurrente de citas. Lo que pide la reunión (`08:51–09:23`) es ver las visitas de los clientes con contrato.

➡️ Sí. Es una **vista de calendario cuyo único origen son los `jobs`**: no tiene eventos propios ni citas. Agrega un aviso para los clientes con contrato que no tienen una próxima visita.
*Confirma: Fran* · ⏳

---

❓ **Q3.4** - **¿Las sedes quedan fuera del MVP y cada planta se registra como un cliente aparte?**: §7 "Sites / locations per client".

➡️ Sí. Por ahora se usa **un cliente por sede** ("FEMSA – planta X"). `client_sites` llega con el diseño de §7, y se migra uniendo los clientes.
*Confirma: Fran* · ⏳

---

❓ **Q3.5** - **¿La inducción se registra como capacitación de cada persona y se agrega una vista por cliente?**: Ya está diseñado (`client_required_trainings` × `trainings`, AR-009). La reunión pide ver por cliente si la inducción está hecha y coordinar la que falta (`09:26–09:38`).

➡️ Sí. **No hay tabla nueva.** Se agrega una vista por cliente que cruza los cursos requeridos con las personas y muestra el estado (vigente, por vencer, falta).
*Confirma: Fran* · ⏳

---

❓ **Q3.6** - **¿"Cuánta plata nos ha dejado un cliente" es lo cobrado, con lo facturado, lo por cobrar y la ganancia al lado?**: `09:40–09:53`.

➡️ Sí. La ficha del cliente muestra, **por año y moneda**, lo facturado, lo cobrado y lo por cobrar. La **ganancia** se agrega cuando DR-026 esté confirmada.
*Confirma: María* · ⏳

---

❓ **Q3.7** - **¿Las ofertas viejas que están en carpetas no se cargan una por una?**: `10:05–10:47`. El handoff no guarda archivos.

➡️ Sí. **No se cargan** las ofertas viejas. Desde que arranque la app, las cotizaciones nuevas se hacen en S-010 y se encuentran buscando. Las históricas entran, si acaso, en la carga aproximada del dashboard histórico.
*Confirma: María* · ⏳

---

## Ronda 4: Cotización y costos por trabajo (depende de Q2.2, Q2.12)

❓ **Q4.1** - **¿Los viáticos de comida se proponen solos según el horario, con montos por comida configurables?**: `06:15–06:32`.

➡️ Sí. Con la hora de inicio, la duración y la cuadrilla, la app propone desayuno, almuerzo o cena. Los montos van en `pricing_settings`. Las líneas se pueden editar. Ver [costos-por-trabajo](modulos/costos-por-trabajo.md).
*Confirma: Alex* · ⏳

---

❓ **Q4.2** - **¿Se crean "tipos de servicio" con desgaste de equipo y plantillas de costos, sin registrar qué máquina se usó?**: La reunión quiere saber qué equipo se usó (`05:50–06:15`). El handoff rechazó el registro de equipos, y en §7 están los tipos de servicio y los equipos.

➡️ Sí. Se crea **`service_types`**, con desgaste por día y líneas que se proponen solas (p. ej. espacio confinado → trípode, medidor, ambulancia). Las máquinas concretas esperan al registro de equipos (§7). Esto adelanta el diseño de §7 "Service types", así que necesita aprobación.
*Confirma: Fran, Alex* · ⏳

---

❓ **Q4.3** - **¿Los consumibles van como un monto estimado por trabajo, sin inventario ni conteo?**: Hay acuerdo en la reunión (`07:32–08:51`).

➡️ Sí. Se usa **una línea de "consumibles"** con un monto de la plantilla del tipo de servicio. Nunca se cuentan unidades.
*Confirma: Alex* · ⏳

---

❓ **Q4.4** - **¿El gasto real se registra con la categoría de gasto, y las categorías se mapean a los rubros de la estimación?**: Para comparar lo cotizado con lo real por rubro, las categorías de `expenses` tienen que coincidir con los `kind` de `quote_estimate_costs`.

➡️ Sí. Cada categoría de gasto lleva un **rubro de estimación** (alimentación, combustible, químicos y materiales…), y la comparación se hace por rubro. Se registra con una selección en el teléfono, no con texto.
*Confirma: Fran* · ⏳

---

❓ **Q4.5** - **¿Las cotizaciones se numeran CT-AA-NN, con un consecutivo que reinicia cada año?**: DR-016 y §9. Las recientes se ven como "CT-26-12".

➡️ Sí. Formato **`CT-{AA}-{NN}`**. El consecutivo es de toda la empresa y reinicia cada año (supuesto, porque el "12" de diciembre de 2026 hace pensar en un reinicio anual).
*Confirma: María* · ⏳

---

❓ **Q4.6** - **¿El resultado real del trabajo se calcula como en DR-026?**: Es una pregunta abierta del handoff (§9): precio neto − gastos directos − mano de obra de los registros de horas × tarifa × (1 + carga).

➡️ Sí. Se usa **DR-026**, con la mano de obra separada como en Q2.12 y la carga real de Q2.9 cuando exista.
*Confirma: Fran* · ⏳

---

## Ronda 5: Recordatorios (depende de Q1.3, Q1.5)

❓ **Q5.1** - **¿Se agregan obligaciones recurrentes con un botón "ya lo hice", aunque el handoff rechazó las listas de tareas?**: La reunión pide el aviso del día 28 para descargar la factura de la CCSS (`03:46–04:21`). La diferencia con una lista de tareas es que esto es **un catálogo fijo de obligaciones periódicas**: no se asignan tareas sueltas.

➡️ Sí. Se crean **`recurring_obligations` + `obligation_completions`**. Los socios no crean tareas ad hoc.
*Confirma: Fran* · ⏳

---

❓ **Q5.2** - **¿Cuando un socio marca "ya lo hice", el aviso desaparece para todos?**:

➡️ Sí. Se resuelve **para todos** y queda registrado quién lo hizo y cuándo. Si nadie lo hace, el aviso sigue visible y resaltado.
*Confirma: María* · ⏳

---

❓ **Q5.3** - **¿El MVP usa un panel en la app y el correo llega después?**:

➡️ Sí. En el MVP hay un **panel "Pendientes"** que se calcula al abrir la app, sin cron. En la fase 2 se agrega un correo diario de resumen (Resend + tarea programada). WhatsApp o push web llegan solo si no alcanza.
*Confirma: Fran* · ⏳

---

❓ **Q5.4** - **¿Los cursos avisan a los 30 y a los 15 días, en lugar de a los 60 y 30 de AR-006?**: La reunión dice "al menos un mes, 15 días antes" (`03:10–03:19`). AR-006 es *candidate*.

➡️ Sí, pero de forma **configurable**. Por defecto se avisa a los 60, 30 y 15 días, lo que cumple con las dos fuentes. Además, AR-009 advierte si el curso vence antes de un trabajo programado.
*Confirma: Fran* · ⏳

---

❓ **Q5.5** - **¿La app solo recuerda y registra que se hizo, y el archivo sigue en el Drive?**: AR-003 no permite subir archivos.

➡️ Sí. **No se sube nada.** Como mucho, un campo con el enlace a la carpeta del Drive en cada obligación.
*Confirma: Fran* · ⏳

---

## Ronda 6: Técnica (depende de las anteriores)

❓ **Q6.1** - **¿El hosting es Netlify, como Aprende y Catalogo?**: Es una pregunta abierta del handoff (§9).

➡️ Sí, **Netlify** con `@netlify/plugin-nextjs`. Es gratis al principio y ya está configurado en los otros repos.
*Confirma: Fran* · ⏳

---

❓ **Q6.2** - **¿El login es por correo con magic link?**: Los usuarios entran poco y desde el teléfono, y no quieren recordar contraseñas.

➡️ Sí. **Magic link o código OTP por correo** en Supabase Auth, con contraseña opcional. Los socios crean los usuarios; no hay registro público.
*Confirma: Fran* · ⏳

---

❓ **Q6.3** - **¿El rol se guarda en una tabla y las RLS lo leen con una función `is_founder()`?**:

➡️ Sí. **`user_roles (auth_user_id, role)`**, o una columna en `people`, y una función SQL `security definer` estable que usan las políticas. Así se evita la recursión de políticas que hubo que arreglar en Catalogo.
*Confirma: Fran* · ⏳

---

❓ **Q6.4** - **¿El proyecto de Supabase en la nube se crea al terminar la Fase 0 en local?**:

➡️ Sí. Todo **en local primero**. Fran crea el proyecto remoto y aplica las migraciones cuando la Fase 0 pasa la verificación. Se usa el plan gratuito mientras alcance (meta de $0–25 al mes).
*Confirma: Fran* · ⏳

---

❓ **Q6.5** - **¿Las tareas programadas se posponen hasta que haya correo?**:

➡️ Sí. **No hay cron en el MVP.** Cuando se agregue el correo, se decide entre pg_cron + Edge Function y Netlify Scheduled Functions.
*Confirma: Fran* · ⏳

---

❓ **Q6.6** - **¿Todas las fechas y horas se manejan en zona `America/Costa_Rica`?**:

➡️ Sí. Las horas de los turnos se guardan como `time` local más la fecha, y los `timestamptz` se muestran en hora de Costa Rica.
*Confirma: Fran* · ⏳

---

## Ronda 7: Supuestos de implementación (handoff ausente)

Al empezar el MVP (5 dic 2026), `docs/fuentes/HANDOFF.html` no estaba en el repo. Fran decidió **inferir el esquema desde `docs/`**. Todo lo de esta ronda es un supuesto tomado al programar y hay que compararlo con el handoff cuando se agregue.

❓ **Q7.1** - **¿El esquema inferido sirve como base?**: Tablas creadas en `supabase/migrations/` (todas con `id`, `created_at`, `updated_at` y RLS solo para socios):
- `people` (full_name, short_name, email, phone, auth_user_id, is_active, notes) y `user_roles` (auth_user_id, role `founder`|`worker`), con `is_founder()`.
- `company` (una sola fila: legal_name, trade_name, legal_id, notes).
- `employments` (person_id, start_date, end_date, daily_rate, currency, hours_per_day, fixed_days_per_week, pay_frequency, ccss_insured, ins_insured, **rest_weekday**, notes). No se permiten dos contrataciones que se traslapen.
- `clients` (name, kind `Cliente`|`Intermediario`, legal_id, contact_name, email, phone, is_active, notes).
- `jobs` (client_id, end_client_id, title, description, status `programado`|`realizado`|`cancelado`, scheduled_date, start_time, amount, currency, notes) y `job_workers` (job_id, person_id, on_client_list).
- `time_entries` (person_id, job_id, work_date, start_time, end_time, break_minutes, hours, is_make_up, notes, created_by): o entrada y salida, o solo `hours`. Sin `unique(person_id, work_date)`; en cambio, la base **rechaza turnos que se traslapan** para la misma persona.
- `holidays`, `payroll_rates` y **`payroll_settings`** (nueva: horario nocturno, límites de jornada, recargos y la base de la hora ordinaria, con fecha de vigencia, para no fijarlos en el código).

➡️ Sí, como base provisional. Cuando llegue el handoff se ajustan nombres y columnas con una migración.
*Confirma: Fran* · ⏳

---

❓ **Q7.2** - **¿Las reglas nuevas de planilla usan IDs provisionales PR-001…PR-009?**: El handoff numera DR-001…DR-027. Para no chocar, el código usa:
PR-001 división del turno por fecha (cruce de medianoche) · PR-002 clasificación de jornada · PR-003 extras contra el límite diario · PR-004 hora ordinaria · PR-005 pago de extras · PR-006 días dobles (feriado o descanso) · PR-007 aguinaldo · PR-008 cargas sociales · PR-009 aviso de horas semanales.

➡️ Sí. Fran les asigna DR-028 en adelante al aprobarlas.
*Confirma: Fran* · ⏳

---

❓ **Q7.3** - **¿El descanso se descuenta en proporción a lo largo del turno?**: No se sabe a qué hora fue el descanso, así que se reparte entre horas diurnas y nocturnas en proporción.

➡️ Sí.
*Confirma: contadora* · ⏳

---

❓ **Q7.4** - **¿Un registro con solo el total de horas (sin horario) se trata como jornada diurna?**:

➡️ Sí. Sin horario no se pueden saber las horas nocturnas.
*Confirma: Fran* · ⏳

---

❓ **Q7.5** - **¿Las extras de un turno son sus últimas horas, y las extras en el día de descanso se pagan igual que en feriado (× 3)?**: Si un turno cruza a un feriado, primero cuentan las horas ordinarias y después las extras, en orden cronológico.

➡️ Sí. El recargo de extras en feriado o descanso está en `payroll_settings.holiday_overtime_multiplier` (3 por defecto).
*Confirma: contadora* · ⏳

---

❓ **Q7.6** - **¿El aguinaldo se acumula por fecha de trabajo y no por fecha de pago?**: La ley habla de salarios *pagados* de diciembre a noviembre. La app no registra pagos de planilla todavía (Q1.4), así que usa la fecha del turno.

➡️ Sí, mientras no exista la planilla completa.
*Confirma: Mayu, contadora* · ⏳

---

❓ **Q7.7** - **¿El aviso semanal usa el límite más estricto de las jornadas trabajadas esa semana?**: P. ej., si hubo un turno nocturno, el límite de la semana es 36 h.

➡️ Sí. Es solo un aviso (Q2.5).
*Confirma: contadora* · ⏳

---

❓ **Q7.8** - **¿El reporte usa los parámetros de jornada vigentes al final del período?**: Las tasas de cargas sí se aplican según la fecha de cada turno.

➡️ Sí. Cambiar parámetros a mitad de mes es raro.
*Confirma: Fran* · ⏳

---

❓ **Q7.9** - **¿Los socios dan acceso desde Personas con una invitación por correo?**: El login es con un código de 6 dígitos (Q6.2). No hay registro público.

**Respuesta:** No hay correo de invitación (Fran, al pasar a Neon, 18 dic 2026; ADR 0003). "Dar acceso" crea el acceso con el correo de la persona y muestra "Ya puede entrar con su correo en <dirección>"; el socio le avisa y la persona entra con el código. Se quitó "Reenviar invitación". El acceso aparece como "Aún no ha entrado" hasta la primera vez que entra. Quitar el acceso borra el rol de socio, no el acceso: sin rol no ve nada.
*Confirma: Fran* · ✏️

---

❓ **Q7.10** - **¿Feriados y tasas del seed son solo de desarrollo?**: `supabase/seed/data.sql` tiene feriados de 2026 y tasas marcadas "(ficticio)". En producción la contadora carga las tasas reales y alguien revisa los feriados del año.

➡️ Sí.
*Confirma: Fran, contadora* · ⏳

---

## Ronda 8: Reunión del 7 dic 2026 (cotización → trabajo y reportes)

Origen: [requisitos-reunion-2026-12-07](requisitos-reunion-2026-12-07.md). Fran decidió el 2026-12-15 **construir los reportes con fotos** (R31). Es una excepción aprobada a AR-003: las fotos de los reportes de servicio son el segundo tipo de archivo permitido, además del archivo de la cotización de proveedor.

❓ **Q8.1** - **¿"Prospecto" se calcula y no se guarda?**: R29, `00:28–01:53`: al aceptar la cotización, el cliente "pasa a clientes".

➡️ Sí. Un cliente es **prospecto** si no tiene ninguna cotización `aceptada` ni ningún trabajo. Es un estado derivado y no se guarda (AGENTS.md). La lista de clientes puede filtrar "Clientes / Prospectos". **No se construye todavía**: hay que confirmarlo.
*Confirma: Fran* · ⏳

---

❓ **Q8.2** - **¿"Aceptar y crear trabajo" crea un solo trabajo, y las visitas múltiples quedan para después?**: R28. Q3.1 habla de crear varias visitas con una frecuencia.

➡️ Sí. El botón marca la cotización como `aceptada` y crea **un** trabajo `programado` con la fecha y la hora que se indican. Para más visitas, se crean más trabajos desde la misma cotización (el botón sigue disponible mientras la cotización esté aceptada). La versión con frecuencia (Q3.1, Q3.2) viene después.
*Confirma: Fran* · ⏳

---

❓ **Q8.3** - **¿El monto del trabajo se propone con el total de la cotización, IVA incluido, y se puede editar?**: El handoff dice que `jobs.amount` lleva el IVA incluido, pero el formulario de trabajos dice "Monto cobrado (sin IVA)".

➡️ Sí. Se propone el **total con IVA** (DR-015), en la moneda de la cotización, como dice el handoff. **Hay que corregir la etiqueta** "(sin IVA)" del formulario de trabajos, o el handoff.
*Confirma: Fran* · ⏳

---

❓ **Q8.4** - **¿Cuáles son los 7 apartados de la plantilla de reporte real?**: `12:48–13:20`: se entiende "siete apartados" y que el primero es la información general del cliente (contacto, frecuencia, un porcentaje).

➡️ Sin supuesto. Hace falta una plantilla real, sin datos personales, para diseñar los apartados. Mientras tanto, el diseño admite apartados libres de tipo texto, datos del cliente o fotos.
*Confirma: Fran* · ⏳

---

❓ **Q8.5** - **¿Las plantillas son por cliente, con la opción de una plantilla general?**: `08:08–08:13`: "una plantilla que ya la tengo de un cliente".

➡️ Sí. `report_templates.client_id` es opcional: si está vacío, la plantilla es general. Cuando exista `service_types` (Q4.2), se puede agregar una plantilla por tipo de servicio.
*Confirma: Fran* · ⏳

---

❓ **Q8.6** - **¿Un reporte lleva como máximo 36 fotos (6 páginas de 3 × 2), reducidas en el navegador antes de subirlas?**:

➡️ Sí. Así se controla el espacio de Storage.
*Confirma: Fran* · ⏳

---

❓ **Q8.7** - **¿Los reportes solo los ven los socios?**: Los trabajadores todavía no entran a la app (fase 7).

➡️ Sí. Hay RLS y una política de Storage solo para socios.
*Confirma: Fran* · ⏳

---

❓ **Q8.8** - **¿El PDF del reporte se genera cuando se pide, igual que el de las cotizaciones (AR-005), y no se guarda?**:

➡️ Sí. Lo que se guarda son los apartados y las fotos. Si se necesita una copia exacta de lo que se envió, se descarga y se manda por correo o chat.
*Confirma: Fran* · ⏳

---

❓ **Q8.9** - **¿Una cotización se edita solo mientras está `borrador` o `enviada`, y solo pasa a `aceptada` con "Aceptar y crear trabajo"?**: R28 dice que la cotización "no es final" hasta que se acepta. S-010 propone, para cambiar una cotización enviada, crear una nueva que reemplace a la anterior (`replaces_quote_id`, *candidate*, todavía sin construir).

➡️ Sí. Mientras la revisión no exista, se puede editar una cotización `enviada`. Una `aceptada`, `rechazada` o `reemplazada` queda de solo lectura. Así un trabajo nunca apunta a una cotización que cambió después de aceptada.
*Confirma: Fran* · ⏳

---

## Ronda 9: Selector de hora y formato de 12 o 24 horas

Origen: Fran, 15 y 16 dic 2026. El `<input type="time">` del navegador abre listas de 24 horas y 60 minutos en las que hay que desplazarse mucho. Las propuestas y el diseño elegido están en [mockups/selector-de-hora.html](mockups/selector-de-hora.html); el plan, en [selector-de-hora-plan.md](selector-de-hora-plan.md).

❓ **Q9.1** - **¿Cómo se ingresa una hora?**

**Respuesta:** Con **dos casillas, hora y minutos**, que abren el teclado numérico del celular y se escriben con el teclado en la computadora. Al completar la hora, el cursor pasa solo a los minutos. Un botón con un ícono abre una **lista**: ruedas de hora y de minutos (los 60) que **dan la vuelta** (23 → 00, 59 → 00), en una ventana al centro de la pantalla. La hora no cambia hasta tocar *Listo*. Si el campo está vacío, las ruedas empiezan en la hora actual.
*Confirma: Fran* · ✅

---

❓ **Q9.2** - **¿Con qué valor empieza el campo y cómo se pone la hora actual?**

**Respuesta:** **Vacío**, salvo al editar y salvo la entrada que Horas propone con la hora de inicio del trabajo, que se mantiene. El botón **Ahora** pone la hora actual al minuto, sin redondear.
*Confirma: Fran* · ✅

---

❓ **Q9.3** - **¿Cómo se ve el selector dentro de un formulario?**

**Respuesta:** A la **altura normal** de los campos de la app. Debajo de las casillas, *Ahora* mide lo mismo que las dos casillas juntas, y el botón de la lista (solo ícono) mide lo mismo que AM/PM. En 24 h el lugar de AM/PM queda vacío, para que el campo mida lo mismo en los dos formatos. En Horas, *Descanso* pasa a su propia fila.
*Confirma: Fran* · ✅

---

❓ **Q9.4** - **¿Cómo funciona el formato de 12 horas?**

**Respuesta:** Es una **preferencia de cada usuario**, con **24 h por defecto**. Cada quien cambia la suya en una sección nueva dentro de Configuración. En 12 h, los botones dicen **AM** y **PM**, y al principio ninguno está elegido: si no se elige uno, el formulario no se guarda y lo pide. Las **pantallas** muestran las horas en el formato del usuario. La **exportación de planilla** (Excel y CSV) siempre usa 24 h, porque la leen otros programas.
*Confirma: Fran* · ✅

---

❓ **Q9.5** - **¿Dónde se usa el selector?**

**Respuesta:** En **todas** las horas que se ingresan en la app, todas con *Ahora*: Horas (registrar y editar), Trabajos (hora de inicio), Calculadora de jornada, Aceptar cotización y el horario nocturno de Parámetros de jornada.
*Confirma: Fran* · ✅

---

## Anexo A: Preguntas abiertas del handoff (§9) y dónde quedaron

| Pregunta del handoff | Dónde |
|---|---|
| ¿El resultado real del trabajo como DR-026? | Q4.6 |
| ¿Ingresos y gastos del mes por devengo (DR-027) o por caja? | **Sin supuesto.** Se recomienda devengo (trabajos realizados), mostrando lo cobrado como columna aparte. *Confirma: Fran* |
| ¿Cómo funciona el ciclo del IVA si ahora se paga mensual? | **Sin supuesto.** Se recomienda quitar `vat_cycle_*` y mostrar el IVA por apartar del mes en curso y de los meses no declarados. *Confirma: Fran, contadora* |
| ¿Lista de precios para cotizar en el sitio? | **Sin supuesto.** Se recomienda posponerla hasta tener `service_types` (Q4.2). *Confirma: Alex* |
| Formato del número de cotización | Q4.5 |
| ¿Construir ya o leer más chats? | Q1.2 |
| ¿El Milestone 1 sigue siendo el dashboard histórico? | Q1.3 |
| Hosting y creación del proyecto de Supabase | Q6.1, Q6.4 |

## Anexo B: Para validar con la contadora

1. Clasificación de jornadas y la regla de las 3,5 h (Q2.4).
2. Extras por día o por semana (Q2.5).
3. Feriados: cuáles son de pago obligatorio y cómo se pagan las extras en feriado (Q2.6).
4. Turnos que cruzan a un feriado (Q2.3).
5. ~~La hora ordinaria de quien gana por día en jornada nocturna (`daily_rate / 8` o `/ 6`).~~ Respondida por Fran (2026-12-15, hoja "Salarios Jornadas"): **`daily_rate / límite de la jornada`** (nocturna × 8/6, mixta × 8/7 de la hora diurna). La migración `20261215000100` pone `hourly_rate_basis = 'jornada'`.
6. Período y base del aguinaldo (Q2.8).
7. Tasas CCSS patronal y obrera vigentes, póliza del INS y base de cotización para quien gana por día (Q2.9).
8. Qué formato le sirve para recibir el reporte (Q2.10).

## Anexo C: Supuestos de mayor riesgo

Si alguno de estos resulta falso, cambia mucho el diseño:

1. **Q1.3**: reordenar el roadmap para poner horas y planilla primero.
2. **Q2.2**: cambiar `time_entries`, que es una tabla *confirmed*.
3. **Q5.1**: introducir obligaciones recurrentes contra un rechazo explícito del handoff.
4. **Q4.2**: adelantar el diseño de `service_types` de §7.
5. **Q2.7**: que no exista un salario mensual fijo.

## Anexo D: Frases de la reunión que no se entienden

Ver la sección 5 de [requisitos-reunion](requisitos-reunion.md#5-frases-que-no-se-entienden-o-que-hay-que-confirmar). En especial, quién es "Raquel" (`02:00`) y qué es "esclación" (`00:23`).
