# Roadmap propuesto

> **Es una propuesta, no está decidida.** Junta el orden que Fran fijó en octubre de 2026 (handoff §8) con lo que la reunión de socios dijo que era más urgente: horas, planilla, aguinaldo y el reporte (ver [requisitos-reunion](requisitos-reunion.md)). Las preguntas Q1.1–Q1.3 de [preguntas-y-supuestos](preguntas-y-supuestos.md) lo pueden cambiar.

## Orden del handoff (referencia)

0. Cimientos
1. Dashboard histórico
2. Cobros
3. Trabajos y horas
4. Cotizador
5. Planilla completa
6. Capacitaciones

## Orden propuesto

| Fase | Contenido | Por qué en este orden | Referencias |
|---|---|---|---|
| **0. Cimientos** | Repo, proyecto de Supabase local, Auth, la relación entre personas y logins, el rol `founder` con RLS, tablas de referencia, Empresa, Personas y contrataciones, Clientes. | Todo depende de esto. | handoff §8; S-003, S-011, S-013 |
| **1. Trabajos y horas** | Trabajos con cuadrilla y hora de inicio; registro de horas con **entrada y salida** desde el teléfono, hecho por los socios; cálculo de jornada, extras y feriados; **reporte de planilla con aguinaldo acumulado y cargas** (solo informativo, no paga). | Es lo "más urgente para todos" (R8). Además produce el dato de horas que necesitan el cotizador y el resultado por trabajo. | S-014, S-013, [planilla-y-horas](modulos/planilla-y-horas.md) |
| **2. Recordatorios básicos** | Panel "Pendientes": cursos por vencer, obligaciones mensuales con "ya lo hice" (CCSS el 28) y cotizaciones por seguir. | Es barato (se calcula al abrir, sin cron) y quita estrés de inmediato (R11–R13). | [recordatorios](modulos/recordatorios.md), AR-006, AR-008 |
| **3. Cotizador y resultado por trabajo** | Primero, cotizaciones con líneas y **"Aceptar y crear trabajo"** (R28; empezado el 15 dic 2026). Después, la estimación con viáticos por horario y tipo de servicio y el PDF; **gastos por trabajo, con el proveedor** (R30, adelantado desde la fase 4); y la comparación de lo cotizado contra lo real. | Es lo segundo más pedido (R20–R27) y lo que más pesaba en la reunión de octubre. La reunión del 7 dic empezó por aquí. | S-010, DR-022, DR-026, [costos-por-trabajo](modulos/costos-por-trabajo.md), [reunión 7 dic](requisitos-reunion-2026-12-07.md) |
| **3b. Reportes de servicio** | Plantillas de reporte que se pueden duplicar, reportes por trabajo y fotos 3 × 2 en un PDF generado. | Aprobado por Fran el 15 dic 2026 (R31). Espera Q8.4–Q8.8. | [reportes-de-servicio](modulos/reportes-de-servicio.md) |
| **4. Finanzas** | Gastos y quién pagó, préstamos, facturas y cobros (por cobrar), IVA por apartar, ingresos y gastos del mes. | Ya está diseñado. Depende de trabajos y cotizaciones para tener sentido. | S-001, S-006, S-015, DR-012, DR-020, DR-025, DR-027 |
| **5. Clientes ampliado** | Calendario de visitas, contratos recurrentes, vista de inducción por cliente, lo que ha dejado cada cliente. | Necesita el historial de trabajos y cobros. | [clientes-contratos-calendario](modulos/clientes-contratos-calendario.md) |
| **6. Dashboard histórico** | Carga aproximada desde los chats, con su procedencia, pantalla de revisión y dashboards. | Requiere extraer datos fuera del repo. Sirve más cuando ya entran datos nuevos de forma ordenada. | handoff §8 Milestone 1 |
| **7. Autoservicio de trabajadores** | Login de trabajadores: sus horas, sus trabajos, sus cursos. | Es un cambio de RLS (AR-007), no de esquema. | §7 |
| **8. Planilla completa** | Boletas, CCSS e INS, vacaciones, incapacidades. Se valida contra las planillas reales antes de pagar. | Es la de mayor riesgo legal y necesita meses de datos de horas. | §3 Payroll |
| Después | Sedes, OCs, SICOP, registro de vehículos y equipos, exportación para la contadora. | §7: esperan diseño. | §7 |

## Trabajo técnico

- **Pantallas en el cliente con TanStack Query** (navegación instantánea, como Catalogo): hecho el 7 dic 2026, ver [ADR 0002](adr/0002-paginas-cliente-con-tanstack-query.md). Falta probarlo a mano contra Supabase y confirmar la región de Netlify.

## Verificación de cada fase (del handoff)

- Pasan el lint, el typecheck y el build.
- Se prueba contra la rama `dev` de Neon (datos ficticios) y en ramas desechables (ADR 0003).
- Entrando como socio, cada cifra derivada se compara con una consulta SQL directa.
- Una petición sin sesión y una sesión de trabajador no ven nada que no deban.
