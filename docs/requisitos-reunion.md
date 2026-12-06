# Requisitos de la reunión de socios comparados con el handoff

Fuente: [`docs/fuentes/Inno app.srt`](fuentes/Inno%20app.srt). Es una transcripción automática con muchos errores, así que lo que sigue es una **interpretación**. Las citas se corrigieron donde el sentido era claro (p. ej. "alginado" → *aguinaldo*, "Arby" → *Arlis*, "hambrina" → *alambrina*, "cortización" → *cotización*).

Valores de **Estado**:

- **cubierto**: el handoff ya lo diseña.
- **parcial**: el handoff tiene una parte.
- **nuevo**: el handoff no lo menciona.
- **§7**: el handoff lo conoce pero no lo diseñó.
- **choca**: contradice algo rechazado o un valor del handoff.

## 1. Planilla y horas (la prioridad de la reunión: "lo más urgente para todos")

| # | Minuto | Necesidad (interpretada) | Handoff | Estado |
|---|---|---|---|---|
| R1 | 00:00–00:16 | Manejar la planilla: hay personas con pago mensual y contrato. | `employments` (tarifa diaria; `pay_frequency` mensual o quincenal). No existe "salario mensual fijo". | parcial |
| R2 | 00:16–00:31 | Un reporte de planilla que muestre el salario ordinario, un concepto que no se entiende ("esclación", ¿escalafón?, ¿anualidad?) y el pago de horas extra. | §7 "Full payroll", "Overtime". | §7 |
| R3 | 00:31–00:41 | Que el reporte muestre al final cuánto se paga de cargas sociales y cuánto va para el aguinaldo. | §7. Las tasas van en una tabla con fechas (§3 Payroll). | §7 |
| R4 | 00:42–01:09 | Aguinaldo por mes y acumulado: "la empresa paga 200 mil de aguinaldo" en el mes y una columna con el acumulado ("en el mes tres dice 600"), para llegar a fin de año sabiendo cuánto hay que pagar. | §7. | §7 |
| R5 | 01:09–01:27 | Por cada trabajo o cliente y por cada día de trabajo, elegir a las personas que van. | `job_workers` es por trabajo, no por día. | parcial |
| R6 | 01:27–01:32 | Registrar la hora de entrada y la hora de salida. | `time_entries.hours` guarda solo las horas, sin entrada ni salida. | **nuevo** |
| R7 | 01:32–01:48 | Para Arlis: la lógica de la jornada mixta cuando se pasa de las horas nocturnas, convertir ese día a jornada nocturna y pagar las extras. | §7 "Overtime, holidays, night work". | §7 |
| R8 | 01:48–02:09 | "Lo más urgente": el registro y control de horas por día, para Arlis y otros (se entiende "Raquel" y "José"), el pago del aguinaldo y el reporte. | En el roadmap del handoff, *Job and hours logging* va en el paso 4 y *Full payroll* en el 6. | **choca** con el orden |
| R9 | 02:09–02:18 | Si hay un sistema que ya lo hace, un reporte para todos, "pero sobre todo de Arlis, por el tema de garantías de trabajo" (garantías laborales). | — | nuevo |
| R10 | 03:19–03:31 | Se paga "dos veces al mes" (¿quincenal?). | `pay_frequency`. Según el handoff, desde finales de 2024 se paga mensual el día 15. | **choca** (hay que confirmar) |

## 2. Recordatorios

| # | Minuto | Necesidad | Handoff | Estado |
|---|---|---|---|---|
| R11 | 02:54–03:19 | Cursos: avisar antes de que toque renovarlos, "al menos un mes, 15 días antes". | AR-006 avisa a los **60 y 30** días. | **choca** con los valores |
| R12 | 03:22–03:46 | Pagos de ley: coordinar con la contadora, Hacienda (ventas/IVA), INS y la Caja. | `company_registrations.renewal_date`; `expenses.covers_until` + AR-008. No hay obligaciones mensuales recurrentes. | parcial |
| R13 | 03:46–04:21 | La factura de la CCSS: se acordó descargarla y guardarla en el Drive, pero siempre se olvida. Quieren un aviso **el día 28**, un botón para que quien lo haga marque "ya lo saqué" y que entonces el aviso desaparezca. Así se quita estrés logístico. | Se rechazaron las listas de tareas ("founder task assignments"). AR-003 no permite archivos (el Drive es externo). | **choca** |

## 3. Clientes

| # | Minuto | Necesidad | Handoff | Estado |
|---|---|---|---|---|
| R14 | 02:18–02:23, 04:30–04:50 | Una lista de clientes clara y lo que se le cobra a cada uno. | `clients`, S-011, `jobs.amount`. | cubierto |
| R15 | 08:51–09:23 | Clientes semestrales, anuales y trimestrales, y verlos en un calendario. | §7 "Recurring contracts". Se rechazó el "Appointments calendar". | §7 / **choca** |
| R16 | 09:26–09:38 | Cursos de inducción por cliente: saber si ya se hicieron y, si no, coordinarlos. | `client_required_trainings`, `trainings`, AR-009, S-014. | cubierto (falta una vista por cliente) |
| R17 | 09:40–09:53 | Cuánta plata nos ha dejado cada cliente. | Milestone 1: "revenue by client". | cubierto (falta definir si es facturado, cobrado o ganancia) |
| R18 | 09:54–10:04 | Reportes, más adelante. | Milestone 1, S-015. | cubierto |
| R19 | 10:05–10:47 | Las ofertas ya enviadas están en carpetas y se pierde tiempo buscando cuál era. | S-010 (cotizaciones con estado; PDF generado que no se guarda). | cubierto (falta decidir si se cargan las viejas) |

## 4. Cotización y costos por trabajo

| # | Minuto | Necesidad | Handoff | Estado |
|---|---|---|---|---|
| R20 | 04:50–05:05 | Asegurarse de que hay ganancia: poder hacer la cotización. | S-010, `quote_estimates`, DR-022. | cubierto |
| R21 | 05:05–05:24 | Al terminar un trabajo, comparar lo que se cobró con lo que se gastó. | DR-026 (*candidate*, espera a Fran); S-014 "compare estimate with actual". | cubierto (pendiente de confirmar) |
| R22 | 05:24–05:50 | Registrar los gastos durante el trabajo y hasta cuánto se gastó en cada rubro. | `expenses.job_id`. No hay rubro por gasto (solo `category_id`). | parcial |
| R23 | 05:43–06:15 | La hoja de Alex tiene el rubro "mantenimiento de equipo". Quieren saber qué equipo se usó en cada trabajo, con equipo predeterminado según el tipo (cocina → robot, hidrolavadora, escaleras). Lo que se debería ahorrar para el equipo hoy no se aparta. | `equipment_wear_per_day` (un monto por día). §7 "Vehicle and equipment register", "Service types". Se rechazó el registro de equipos. | §7 / **choca** |
| R24 | 06:15–06:32 | Viáticos según el horario del trabajo: desayuno, almuerzo, cena, y transporte. | `quote_estimate_costs.kind` (alimentación, combustible…). §7 "Viáticos". `jobs.start_time` es *candidate*. | parcial |
| R25 | 06:32–06:44 | Consumibles pequeños como esponjas y alambrina. | `químicos y materiales`. El handoff dice que "small consumables are never charged". | parcial |
| R26 | 06:44–07:32 | Un modo administrativo para agregar opciones a las listas. Alex insiste en que sea fácil: la gente llega cansada del trabajo, así que **seleccionar en vez de escribir**. | S-008 Catálogos (*candidate*). | cubierto + principio |
| R27 | 07:32–08:51 | Objeción: **no** llevar la cuenta de la alambrina ni un inventario ("tenemos 12 alambrinas"). Es más trabajo del que ayuda. Basta con un estimado de cuánto se ocupa. | Coincide con el handoff (no hay inventario). | cubierto |

## 5. Frases que no se entienden o que hay que confirmar

- 00:23 "esclación a un" → ¿escalafón?, ¿anualidad?, ¿"escala salarial"?
- 01:16 "un mono de trabajo" → ¿"un *modo* de trabajo"? ¿"un *módulo* de trabajo"?
- 02:00 "con paramadía, para Raqueli" → ¿"por día, para Raquel"? ¿Quién es Raquel?
- 02:32–02:50 "Para luz y las politas… tenemos programas… un poco de acertar, un poco de muro" → no se entiende. ¿Pólizas? ¿Programas que ya usan?
- 03:19 "Honestly, esto no les properties…" → Whisper inventó esa frase.
- 08:04–08:40 → casi todo inventado por Whisper.
- 10:13–10:21 "dar la captura y la oferta con lo que es en policía" → ¿"con lo que es la póliza"? ¿Se adjunta la póliza del INS a la oferta?
- 10:47 en adelante → no se entiende.
