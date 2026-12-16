# Módulo: Planilla y horas

> Estado: **idea, no está diseñado.** El handoff lo pone en §7 ("Overtime, holidays, night work", "Full payroll", "Worker self-service"). La reunión lo pidió como lo más urgente (R1–R10 en [requisitos-reunion](../requisitos-reunion.md)). No se construye hasta que Fran confirme las preguntas de la Ronda 2 en [preguntas-y-supuestos](../preguntas-y-supuestos.md).

## Para qué

1. Saber exactamente quién trabajó, en qué trabajo, en qué día y de qué hora a qué hora.
2. Calcular por sí solo la jornada (diurna, mixta o nocturna), las horas extra y los feriados, y dejar de hacerlo a mano o de olvidarlo.
3. Tener un reporte por persona y período con el salario ordinario, las extras, las cargas sociales, el aguinaldo del mes y el acumulado. Sirve para que Mayu y la contadora preparen la planilla, y como respaldo de las garantías laborales de Arlis (R9).
4. Con eso, conocer el costo real por hora (con cargas) y el costo de mano de obra de cada trabajo (DR-026).

## Historias de usuario

- **Como socio**, en el teléfono abro el trabajo de hoy, elijo quiénes fueron (de la cuadrilla ya asignada) y para cada uno pongo la hora de entrada y la de salida. Por defecto se propone la hora de inicio del trabajo.
- **Como socio**, registro un día sin trabajo (limpiar equipo, prospección) o horas que reponen una ausencia.
- **Como socio**, veo de inmediato si un turno queda como diurno, mixto o nocturno, y cuántas horas extra tiene.
- **Como socio**, marco un día como feriado (o la app lo sabe por el calendario de feriados) y se paga doble.
- **Como Mayu**, genero el reporte de un período (una quincena o un mes) para todos o para una persona, y lo exporto.
- **Como socio**, veo cuánto se lleva de aguinaldo este año por persona y en total, para apartar la plata.
- **Más adelante, como trabajador**, registro mis horas y veo mis trabajos (AR-007; es un cambio de permisos, no de esquema).

## Flujo de registro (supuesto)

```
Trabajo (S-014) ─► Cuadrilla del día ─► por persona: entrada / salida ─► guardar
                                       └► la app calcula: horas, jornada, extras, nocturnas
```

- Un turno puede pasar de medianoche (los trabajos nocturnos de campanas empiezan de noche). En ese caso el registro va a la **fecha en que empezó** el turno.
- Si el trabajo dura varios días, el registro es por persona y por día.

## Cálculos (lógica pura en `src/domain/payroll/`)

Las reglas exactas están en [legislacion-laboral-cr](../reglas-de-negocio/legislacion-laboral-cr.md) y las **tiene que validar la contadora**. Resumen:

1. **Horas** = salida − entrada (− descanso, si se registra).
2. **Horas nocturnas** = las que caen entre las 19:00 y las 5:00.
3. **Jornada del turno**:
   - diurna si no tiene horas nocturnas;
   - nocturna si son todas nocturnas, o si es mixta con 3,5 h nocturnas o más;
   - mixta en los demás casos.
4. **Límite ordinario** según la jornada: 8, 7 o 6 h.
5. **Horas extra** = horas − límite (si sale positivo). Se pagan a 1,5 × la hora ordinaria.
6. **Feriado de pago obligatorio trabajado** = las horas al doble (y las extras de ese día, al doble de 1,5 = 3 ×, pendiente de validar).
7. **Hora ordinaria** = `employments.daily_rate / límite de la jornada` (8, 7 o 6 h): una hora nocturna vale la diurna × 8/6 y una mixta × 8/7. Lo confirmó Fran con su hoja "Salarios Jornadas" (parámetro `hourly_rate_basis = 'jornada'`).
8. **Salario del período** = Σ ordinario + Σ extras + Σ feriados.
9. **Aguinaldo del mes** = salario bruto del mes / 12. **Acumulado** = suma desde el 1 de diciembre.
10. **Cargas sociales** = salario × tasas vigentes en la fecha (tabla `payroll_rates` con fechas). Se muestran por separado la parte patronal, la obrera (absorbida, DR-023) y el INS.

## Cambios que se proponen al esquema (deltas sobre el handoff)

| Cambio | Por qué | Riesgo |
|---|---|---|
| `time_entries.start_time time`, `end_time time` (nullable) y `break_minutes integer default 0` | R6. `hours` se puede derivar cuando están las dos horas; se mantiene `hours` para días sin hora. | Cambia una tabla *confirmed*. Las horas derivadas no se guardan (§3), así que `hours` solo se usa cuando no hay hora de entrada y salida. |
| Quitar `unique(person_id, work_date)` o agregar un número de turno | Una persona podría tener dos turnos el mismo día (dos trabajos). | Hay que confirmarlo. |
| Tabla `holidays (holiday_date, name, is_mandatory_paid)` | Feriados dobles. | Baja. |
| Tabla `payroll_rates (name, rate_pct, payer, effective_from, effective_to)` | Tasas CCSS e INS con fechas (§3). | Baja. |
| ¿`employments.monthly_salary`? | R1 dice "pago mensual con contrato". Hoy todo es tarifa diaria. | Hay que confirmar si existe algún asalariado mensual. |
| No se guarda una tabla `payroll_runs` en el MVP | El reporte se calcula; los pagos siguen registrándose como gastos hasta que exista la planilla completa (§3). | — |

## Calculadora de jornada

Pantalla **Planilla › Calculadora** (`/planilla/calculadora`), solo para socios. Reemplaza la hoja "Salarios Jornadas" de Fran.

- **Entradas**: entrada, salida, salario por hora (la hora de una jornada diurna) y si es feriado. Feriado marca el día en que empieza el turno (Q2.3).
- **Resumen**: el mismo de la hoja, para hacerle captura y mandárselo al trabajador. Muestra inicio, fin, total de horas, horas regulares y su pago, horas extras y su pago, horas nocturnas, tipo de jornada, feriado, salario base por hora y total.
- Usa **el mismo código y los parámetros vigentes** que el reporte de planilla (`src/domain/payroll/calculator.ts`), así que los dos siempre dan lo mismo. No guarda nada.
- Los casos de prueba de la hoja están en `tests/unit/payroll/calculator.test.ts`.

## Reporte (supuesto del MVP)

Una tabla por persona y período:

| Persona | Días | Horas ord. | Horas ext. | Horas noct. | Horas feriado | Salario ord. | Extras | Feriados | **Bruto** | CCSS patronal | CCSS obrero (absorbido) | INS | Aguinaldo mes | **Aguinaldo acumulado** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

Va con totales por columna y se puede exportar a CSV o Excel (la contadora trabaja en Excel). Se puede abrir el detalle de los turnos de cada persona.

## Criterios de aceptación (borrador)

- Un turno de 18:00 a 02:00 (8 h, 7 nocturnas) queda como **nocturno**, con 6 h ordinarias y 2 extras.
- Un turno de 14:00 a 22:00 (8 h, 3 nocturnas) queda como **mixto**, con 7 h ordinarias y 1 extra.
- Un turno de 7:00 a 17:00 (10 h) queda como **diurno**, con 8 h ordinarias y 2 extras.
- Con ₡200 000 de aguinaldo por mes, en marzo (contando desde diciembre: dic, ene, feb, mar = 4 meses) el acumulado es ₡800 000. *Ojo*: la reunión dice "mes 3 → 600", lo que hace pensar que cuentan desde enero. Ver Q2.8.
- Ningún trabajador ve el reporte (RLS).
- Cada regla tiene un test con su ID (se asignarán DR-028 en adelante cuando Fran las apruebe).
