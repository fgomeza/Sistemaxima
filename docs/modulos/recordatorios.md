# Módulo: Recordatorios

> Estado: **idea.** Una parte ya está en el handoff: AR-006 (cursos), AR-008 (períodos pagados que se vencen), `company_registrations.renewal_date`, `quotes.follow_up_date` y `supplier_quotes.valid_until`. La reunión pide además **obligaciones mensuales recurrentes con confirmación** (R11–R13), algo que se acerca a las listas de tareas que el handoff rechazó. Fran tiene que decidirlo (Ronda 5).

## Para qué

Que la app se acuerde de lo que siempre se olvida, para quitarles a los socios el estrés de "tengo que hacer esto, pero todavía no puedo".

## Tipos de recordatorio

| Tipo | Origen | Cuándo avisa | Cómo se apaga | En el handoff |
|---|---|---|---|---|
| Curso por vencer | `trainings.expires_on` | Supuesto: a los 30 y 15 días (reunión) o a los 60 y 30 (AR-006); ver Q5.4 | Al registrar la capacitación renovada | AR-006 *candidate* |
| Período pagado por vencer (suscripciones, pólizas, marchamo) | `expenses.covers_until` | 30 días antes y el mismo día | Al registrar un gasto posterior del mismo proveedor y categoría | AR-008 *candidate* |
| Registro por renovar (patente, declaraciones anuales) | `company_registrations.renewal_date` | 30 días antes | Al editar la fecha | parcial |
| Cotización por seguir | `quotes.follow_up_date` | Ese día | Al cambiar la fecha o el estado | S-010 |
| **Obligación mensual recurrente** | **nuevo**: `recurring_obligations` | El día configurado (p. ej. el 28) | **Botón "Ya lo hice"**. Queda registrado quién y cuándo, y desaparece para todos. | **nuevo / choca con lo rechazado** |

### Obligaciones recurrentes de partida (supuesto)

| Obligación | Día | Responsable habitual |
|---|---|---|
| Descargar la factura de la CCSS y guardarla en el Drive | 28 de cada mes | Mayu |
| Enviarle a la contadora las facturas y los gastos del mes (IVA) | Supuesto: el día 5 | María |
| Pagar la factura de la CCSS | Supuesto: según el vencimiento | Mayu |
| Pagar el INS | Supuesto: mensual | Mayu |
| Patente municipal | Trimestral | María |
| Pagar la planilla | El 15 (o quincenal; ver Q2.0) | Fran / Mayu |

## Propuesta de esquema (delta)

```
recurring_obligations (name, description, frequency 'mensual'|'trimestral'|'anual',
                       day_of_month, months int[] null, responsible_person_id null,
                       is_active)
obligation_completions (recurring_obligation_id, period date, completed_by_person_id,
                        completed_at, notes)
```

- Si en un período no hay una fila en `obligation_completions`, la obligación está **pendiente**. Ese estado se calcula, no se guarda.
- No se sube ningún archivo (AR-003). La factura se sigue guardando en el Drive. La app solo recuerda y deja registro de que se hizo.

## Canal

- **MVP (supuesto)**: un panel "Pendientes" en la pantalla de inicio de los socios, con un número en el menú. Se calcula cada vez que se abre, así que no requiere cron.
- **Fase 2**: un correo diario de resumen con una tarea programada (pg_cron + Edge Function, o Netlify Scheduled Function) y un proveedor como Resend (plan gratuito).
- **Más adelante**: push web o WhatsApp, si el correo no alcanza. WhatsApp es donde viven los socios, pero la API de WhatsApp Business tiene costo y trámite.

## Criterios de aceptación (borrador)

- El 28 de cada mes, todos los socios ven "Descargar factura CCSS".
- Cuando uno marca "Ya lo hice", el aviso desaparece para todos y en el historial queda quién lo hizo y cuándo.
- Si nadie lo marca, el aviso sigue ahí (resaltado) en los días siguientes, hasta que alguien lo haga.
