# Reunión del 7 de diciembre de 2026 comparada con el handoff

Fuente: `Sistemaxima 2026-12-07.srt` (grabación de Fran, fuera del repo). Es una transcripción automática todavía peor que la de la [primera reunión](requisitos-reunion.md): cerca del 70 % es ruido o texto inventado por Whisper. Lo que sigue es una **interpretación**, corregida por Fran donde hacía falta (2026-12-15).

Los valores de **Estado** son los mismos que en [requisitos-reunion](requisitos-reunion.md). La numeración sigue desde R28.

## Requisitos

| # | Minuto | Necesidad (interpretada) | Handoff | Estado |
|---|---|---|---|---|
| R28 | 00:52–01:53 | Cuando se acepta una cotización, con **un solo check** se crea el **trabajo** con todos los datos de la cotización, y ahí se le asignan las personas que van a trabajar. Hasta entonces la cotización puede cambiar: "no es final". | S-010: "create the jobs (visits) for an accepted quote"; `jobs.quote_id`; DR-019 (*candidate*). | cubierto (sin construir) |
| R29 | 00:28–01:53 | Al aceptar la cotización, el cliente "pasa a clientes", "a la lista de clientes". Se entiende que antes era un **prospecto**. | No existe. `clients` no tiene estado de prospecto. | **nuevo** → Q8.1 |
| R30 | 02:00–03:30 | Al registrar un gasto (materiales, granalla, piezas que hay que comprar), elegirlo del proyecto o trabajo y de la lista de empresas donde se compra. Así se sabe "indirectamente" cuánto deja cada trabajo. | `expenses.job_id`, `vendors` (S-007), DR-026 (*candidate*). | cubierto (fase 4 del roadmap) |
| R31 | 07:44–19:30 | **Reportes de inspección o servicio** a partir de una plantilla que ya se usa con un cliente: unos **7 apartados** (el primero con la información general del cliente, el contacto, la frecuencia, porcentajes…), **fotos a 6 por página (3 × 2)**, y la posibilidad de **duplicar una plantilla** para crear un reporte nuevo. | Rechazado: "site-visit checklists, report-sent tracking, photo permissions". AR-003 solo permite un archivo por cotización de proveedor. El handoff sí menciona que, después de cada limpieza de campanas, se envía un reporte con fotos de antes y después. | **choca** → **aprobado por Fran (2026-12-15), con fotos**. Ver [reportes-de-servicio](modulos/reportes-de-servicio.md). |

## Frases que no se entienden o que hay que confirmar

- 02:58–03:10 "cargo a Masco", "el gasto se lo cargo a las Masco" → ¿Masco es un cliente o un proyecto?
- 02:06–03:00 "granilla" → ¿*granalla* (el abrasivo)?
- 03:14–03:30 "un… pre-approval… es una utilidad" → ¿se habla de una aprobación previa del gasto o de la utilidad del trabajo? El handoff rechazó las aprobaciones entre socios.
- 03:56 "¿No nos cuesta tener que integrar una pieza?" → no se entiende.
- 04:00–07:00 y 08:13–09:43 → casi todo inventado por Whisper.
- 07:01 "cada tres meses" → frecuencia trimestral de un cliente (R15, Q3.1).
- 12:00–17:30 → solo se entiende "reportes", "siete apartados", "información general del cliente", "85 %", "frecuencia" y "contacto".
- 17:47–18:16 "4 por página… 6… 3 por 2" → se interpreta como 6 fotos por página en una cuadrícula de 3 × 2.
- 19:00–19:30 "de plantillas… no se puede duplicar… crear un nuevo documento con esta plantilla" → hoy, en la herramienta que usan, la plantilla no se puede duplicar. Quieren poder hacerlo.
