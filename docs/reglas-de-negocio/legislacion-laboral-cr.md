# Reglas laborales de Costa Rica para la planilla

> ⚠️ **Hay que validar todo con la contadora y con Mayu antes de programarlo.** Es un resumen general del Código de Trabajo hecho para diseñar, no es asesoría legal. Las cifras de porcentajes **no** se copian al código: van en la tabla `payroll_rates` con fechas, y la contadora las carga o las confirma. Según el handoff (§3), ningún resultado se usa para pagar hasta compararlo con planillas reales de la CCSS.

## Jornadas

| Jornada | Horario | Máx. diario | Máx. semanal |
|---|---|---|---|
| Diurna | 5:00 – 19:00 | 8 h (hasta 10 h en jornada acumulativa, para tener el sábado libre) | 48 h |
| Nocturna | 19:00 – 5:00 | 6 h | 36 h |
| Mixta | combina las dos | 7 h | 42 h |

- Una jornada mixta con **3,5 horas nocturnas o más** se trata como **nocturna**.
- **Para validar**:
  - ¿Innovaxima usa la jornada acumulativa?
  - ¿Las extras se cuentan contra el límite diario, el semanal o los dos?
  - ¿Cómo se trata a quien trabaja menos días de los fijos?

## Horas extra

- Es el tiempo que pasa del límite de la jornada (y de lo pactado si es menor).
- Se pagan a **150 %** de la hora ordinaria.
- La jornada ordinaria más las extras no puede pasar de 12 h por día.
- **Para validar**: ¿la hora ordinaria de una persona que gana por día es `daily_rate / 8` aunque el turno sea nocturno (límite de 6 h)? Es decir, ¿la tarifa diaria paga "una jornada", sea cual sea su tipo?

## Feriados y descanso

- Hay feriados **de pago obligatorio** y otros que no lo son. Trabajar un feriado de pago obligatorio se paga **doble**.
- Al menos un día de descanso por semana. Trabajarlo se paga doble.
- La lista de feriados cambia (algunos se trasladan al lunes por ley). Por eso va en la tabla `holidays` y se revisa cada año.
- **Para validar**: ¿cómo se pagan las extras en un feriado? ¿Cuál es el día de descanso de cada trabajador por día?

## Aguinaldo

- Es la suma de los **salarios ordinarios y extraordinarios** pagados entre el **1 de diciembre del año anterior y el 30 de noviembre**, dividida entre 12.
- Se paga dentro de los primeros 20 días de diciembre.
- Si la persona deja de trabajar antes, se paga en proporción.
- No paga cargas sociales.
- Mes a mes, el aguinaldo provisionado es el salario bruto del mes / 12. El acumulado es la suma desde diciembre.
- **Para validar**: en la reunión dijeron "en el mes 3 dice 600" con 200 mil por mes. Eso calza si el mes 1 es diciembre y el mes 3 es febrero. ¿Así lo entienden?

## Cargas sociales

| Concepto | Paga | Dónde |
|---|---|---|
| CCSS – parte patronal (SEM, IVM, Banco Popular, asignaciones familiares, IMAS, INA, LPT…) | Empresa | Factura mensual de la CCSS |
| CCSS – parte obrera (SEM, IVM, Banco Popular) | El trabajador, **pero Innovaxima la absorbe** (DR-023) | Misma factura |
| Póliza de riesgos del trabajo | Empresa | INS |

- **Observación para validar**: si la empresa absorbe la parte obrera, el costo real sobre el salario es aproximadamente **patronal + obrera + INS**, no solo la patronal. Puede ser la razón de que el intermediario use **37 %** mientras Innovaxima usa **27 %** (handoff §2). Con las tasas reales en `payroll_rates` se puede calcular `labor_burden_pct` en vez de adivinarlo (§7 "Labour-burden calibration").
- **Para validar**:
  - ¿Sobre qué base se cotiza cuando el trabajador gana por día? ¿Lo que se reporta a la CCSS coincide con lo pagado?
  - ¿Hay base mínima contributiva?
  - ¿Cómo cobra el INS: sobre la planilla reportada o con una prima fija?

## Fuera del MVP (pero el esquema no debe impedirlo)

Vacaciones (2 semanas por cada 50 semanas trabajadas), incapacidades, preaviso y cesantía en la liquidación, la boleta de pago y el cálculo del impuesto sobre la renta del salario (no aplica con los montos actuales, pero hay que confirmarlo).
