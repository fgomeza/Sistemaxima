# Módulo: Clientes, contratos recurrentes y calendario de visitas

> Estado: los clientes, cotizaciones, trabajos y requisitos de cursos están **diseñados** en el handoff (S-010, S-011, S-014, `client_required_trainings`). Los contratos recurrentes, las sedes y los tipos de servicio están en §7 (**no diseñados**). La reunión pide ver la frecuencia en un calendario (R15), y el handoff había rechazado un "calendario de citas".

## Para qué

1. Tener la lista de clientes clara, con lo que se le cobra a cada uno y lo que ha dejado (R14, R17).
2. Que no se pase la próxima visita de un cliente trimestral, cuatrimestral, semestral o anual (R15).
3. Saber, por cliente, qué cursos de inducción hay que tener y quién los tiene (R16).
4. Encontrar rápido cualquier cotización enviada (R19).

## Propuesta: contrato recurrente (delta, §7)

Hoy un contrato se modela como una cotización aceptada con varios trabajos `programado`. La propuesta es agregar el concepto de contrato solo si lo de abajo no alcanza:

```
service_contracts (client_id, end_client_id null, site_id null, quote_id null,
                   service_type, frequency 'bimestral'|'trimestral'|'cuatrimestral'|'semestral'|'anual',
                   visits_total int null, start_date, end_date null,
                   price_per_visit, currency, notes)
```

- `jobs.service_contract_id` (nullable) habilita el contador "visita 6 de 9", que se calcula.
- Al crear el contrato, la app **propone** las fechas de las visitas según la frecuencia y crea los trabajos `programado`. El socio puede moverlas.
- **Supuesto de MVP**: no se crea esta tabla todavía. Al aceptar una cotización, la acción "crear visitas" de S-010 recibe una frecuencia y una cantidad, y crea los trabajos `programado`. Con eso ya hay calendario y no se toca el esquema.

## De cotización a trabajo (reunión del 7 dic)

R28: en S-010, al aceptar una cotización con un check, se crea el trabajo con los datos de la cotización (cliente, cliente final, descripción, monto). La cuadrilla se asigna después, en el trabajo. Una cotización puede tener varios trabajos (Q8.2).

R29: un cliente que solo tiene cotizaciones sería un **prospecto**, que "pasa a clientes" cuando se acepta una cotización. Se propone calcularlo, sin guardarlo (Q8.1, sin construir).

## Calendario de visitas

- Es una vista (mes o lista) de los `jobs` con fecha, y muestra los `programado` y los `realizado`. **No es un calendario de citas**: no tiene eventos sueltos, solo trabajos.
- En cada trabajo muestra el cliente, el cliente final, la hora de inicio, la cuadrilla y las advertencias de cursos (AR-009).
- Avisa de los clientes con contrato que no tienen una próxima visita programada.
- Como su único origen son los trabajos, no contradice el rechazo del handoff (ver Q3.3).

## Sedes (§7)

Un cliente con varias plantas (p. ej. FEMSA, Boston Scientific Heredia y Cartago) necesita requisitos de acceso y contactos por sede. **Supuesto**: queda fuera del MVP. Mientras tanto, cada sede se registra como un cliente distinto con un nombre claro ("Boston Scientific – Cartago"). Lo que no hay que hacer es cerrarle la puerta a una tabla `client_sites` más adelante.

## Inducción por cliente

Ya está diseñada. Falta una **vista por cliente**: sus cursos requeridos × las personas, con los estados ✅ vigente, ⚠️ vence antes de la próxima visita y ❌ no lo tiene, para coordinar los que faltan.

## Lo que ha dejado cada cliente

Para cada cliente se muestra:

- lo **facturado** (Σ `client_invoices.amount`);
- lo **cobrado** (Σ `client_payments`);
- lo **por cobrar** (DR-020);
- más adelante, la **ganancia** (Σ DR-026 de sus trabajos).

Todo va por año y por moneda. **Supuesto**: "cuánta plata nos ha dejado" se refiere a lo cobrado, con la ganancia como columna aparte cuando DR-026 esté confirmada (Q3.6).

## Cotizaciones fáciles de encontrar

S-010 ya lo resuelve: se busca por cliente, número, estado y fecha. El PDF se genera cuando se pide (AR-005). **Supuesto**: las ofertas viejas que están en carpetas no se cargan una por una. Solo entran, si acaso, en la carga histórica aproximada del Milestone 1 (Q3.7).
