# Módulo: Costos por trabajo (cotizado contra real)

> Estado: la estimación (DR-022, `quote_estimates`, `pricing_settings`) está **confirmada**. El resultado real de un trabajo (DR-026) es *candidate* y espera a Fran. Los viáticos por horario y el equipo por tipo de servicio son pedidos de la reunión (R20–R27) que el handoff tiene en §7.

## Para qué

Saber, antes del trabajo, que la cotización deja ganancia, y después del trabajo, cuánto dejó de verdad. Hay que hacerlo **sin agregar trabajo administrativo**: si registrar cuesta más de lo que ayuda, no se va a hacer (R26, R27).

## Antes: la estimación (ya diseñada)

Según DR-022, el costo se arma con:

- mano de obra: cuadrilla × días × horas × costo por hora × (1 + carga %);
- desgaste de equipo por día;
- otros costos.

Al costo se le suman el colchón (15 %), la ganancia (40–50 %) y, si aplica, el descuento por contrato.

### Lo que agrega la reunión

1. **Viáticos según el horario** (R24). Con la hora de inicio, la duración y la cuadrilla, la app **propone** las líneas de alimentación:

   | Comida | Se propone si el turno cubre… (supuesto) |
   |---|---|
   | Desayuno | las 6:00–8:00 |
   | Almuerzo | las 11:30–13:30 |
   | Cena | las 18:00–20:00 |

   El cálculo es: cantidad = personas × días × comidas, multiplicada por el monto por comida que se define en `pricing_settings` (columnas nuevas: `breakfast_cost`, `lunch_cost`, `dinner_cost`). El transporte (combustible y peajes) se calcula con los km o se escribe a mano. Las líneas propuestas se pueden editar.

2. **Equipo por tipo de servicio** (R23). La propuesta mínima que respeta el rechazo del registro de equipos:
   - una lista `service_types` (campanas, tanque, tanque con espacio confinado, lonas, bóvedas, pintura, otro);
   - para cada tipo, el **desgaste por día** y las **plantillas de costos**: líneas que se proponen solas al elegir el tipo (p. ej. tanque con espacio confinado → alquiler de trípode, medidor de atmósfera, ambulancia);
   - **no** se registra qué máquina en concreto se usó. Eso se hará cuando exista el registro de equipos (§7).

   Lo de "ahorros para el equipo que no se están guardando" se resuelve mostrando en el resultado mensual (S-015) la suma del desgaste de equipo cobrado. Es la plata que *debería* apartarse.

3. **Consumibles sin inventario** (R25, R27). Se resuelve con una sola línea de "consumibles" con un monto estimado por tipo de servicio (de la plantilla). **Nunca** se cuentan unidades ni se lleva existencia.

## Después: el resultado real

Según DR-026, es el precio neto menos los gastos directos del trabajo menos la mano de obra de los registros de horas. Con el módulo de [planilla y horas](planilla-y-horas.md), la mano de obra incluye las extras, las nocturnas y los feriados reales.

### Cómo se registra lo real con poco esfuerzo (supuesto)

- Los gastos del trabajo se registran como `expenses` con `job_id`, igual que hoy, desde el teléfono, eligiendo la categoría (alimentación, combustible, químicos y materiales…). Es una selección, no texto libre.
- Los consumibles reales **no** se registran uno por uno. Se usa el estimado de la plantilla, salvo que haya una compra específica para el trabajo.
- En la pantalla del trabajo hay una comparación por rubro:

  | Rubro | Estimado | Real | Diferencia |
  |---|---|---|---|
  | Mano de obra (con cargas) | | | |
  | Alimentación | | | |
  | Transporte | | | |
  | Químicos y materiales | | | |
  | Alquileres | | | |
  | Desgaste de equipo | | (= estimado) | |
  | **Total costo** | | | |
  | Precio neto | | | |
  | **Resultado** | | | |

  Para poder comparar por rubro, las categorías de gasto tienen que coincidir con los `kind` de `quote_estimate_costs`. Ver Q4.4.

## Deltas al esquema

| Cambio | Por qué |
|---|---|
| `pricing_settings.breakfast_cost`, `lunch_cost`, `dinner_cost` | Viáticos que se proponen solos |
| `service_types (name, equipment_wear_per_day, notes)` + `service_type_cost_templates (service_type_id, kind, description, quantity_formula?, unit_cost)` | Plantillas por tipo de servicio |
| `quotes.service_type_id`, `jobs.service_type_id` (nullable) | Tipo de servicio (§7), que sirve también para los reportes del Milestone 1 |
| Mapear `expense_categories` → `quote_estimate_costs.kind` | Comparar por rubro |
