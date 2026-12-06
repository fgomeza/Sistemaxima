# Glosario

Lenguaje del negocio. La interfaz y el código usan estos términos. En la columna **Código** va el nombre en inglés que se usa en tablas y columnas, cuando ya existe en el handoff. Los términos marcados con *(reunión)* vienen de la reunión de socios y todavía no están en el handoff.

## Empresa y personas

| Término | Definición | Código | Evitar |
|---|---|---|---|
| **Socio** | Uno de los cuatro fundadores, con 25 % cada uno y el mismo peso. Tiene rol `founder` en la app. | `shareholdings`, rol `founder` | dueño, jefe, admin |
| **Trabajador** | Persona de campo contratada por día o por hora. Tiene rol `worker`. | `people` + `employments` | empleado (se usa para cualquiera en planilla), peón |
| **Persona** | Cualquier individuo de la empresa, socio o trabajador. Quien es externo a la empresa es un *proveedor*. | `people` | usuario (una persona puede no tener login) |
| **Contratación** | Condiciones de pago de una persona durante un período: tarifa diaria, horas por día, días fijos, frecuencia de pago, CCSS e INS. Un cambio de condiciones cierra la contratación y abre otra. | `employments` | contrato (se reserva para clientes) |
| **Proveedor** | Tercero al que se le paga o se le pide cotización: proveedores, notaría, contadora, quien da cursos, prestamista. | `vendors` | |

## Ventas y operaciones

| Término | Definición | Código | Evitar |
|---|---|---|---|
| **Cliente** | Empresa o persona a la que se le cotiza y se le trabaja. Puede ser *Cliente* o *Intermediario*. | `clients` | |
| **Intermediario** | Empresa que tiene el contrato con el cliente final y subcontrata a Innovaxima (p. ej. Salvavidas, Sodexo). Se le cotiza y se le factura a él. | `clients.kind = 'Intermediario'` | |
| **Cliente final** | Dueño del sitio donde se trabaja cuando hay un intermediario de por medio. | `end_client_id` | |
| **Sede** *(no diseñado)* | Planta o edificio de un cliente, con su propio contrato, horario y reglas de acceso. | — | sucursal |
| **Cotización** | Oferta formal que se le envía a un cliente, con líneas, IVA y condiciones. Tiene un número consecutivo. | `quotes` | oferta (sinónimo aceptado en la conversación, pero en la app se llama cotización) |
| **Estimación** | Cálculo del costo y del precio sugerido detrás de una cotización (DR-022). | `quote_estimates` | presupuesto |
| **Trabajo** | Cada visita a un sitio de un cliente, programada o realizada. Cada visita de un contrato recurrente es un trabajo aparte. | `jobs` | servicio, proyecto, orden |
| **Cuadrilla** | Personas asignadas a un trabajo. | `job_workers` | equipo (se reserva para máquinas) |
| **Contrato recurrente** *(no diseñado)* | Acuerdo de N visitas al año (trimestral, cuatrimestral, semestral, anual), a veces por varios años ("visita 6 de 9"). | — | |
| **Frecuencia** *(reunión)* | Cada cuánto se visita a un cliente: trimestral, cuatrimestral, semestral, anual. | — | |
| **Tipo de servicio** *(no diseñado)* | Campanas, tanques (con o sin espacio confinado), lonas, bóvedas, pintura u otro. | — | |
| **Capacitación** | Curso que tomó una persona, con fecha de vencimiento. | `trainings` | certificación |
| **Curso de inducción** | Capacitación propia de un cliente, que es requisito para entrar a su sitio. | `client_required_trainings` | |
| **Lista de acceso** | Lista o permiso del cliente donde tiene que aparecer cada persona de la cuadrilla. | `job_workers.on_client_list` | |

## Planilla y horas

| Término | Definición | Código | Evitar |
|---|---|---|---|
| **Registro de horas** | Horas que trabajó una persona en un día, según la hoja firmada. | `time_entries` | marca, ponchado |
| **Hora de entrada / salida** *(reunión)* | Inicio y fin del turno de una persona en un día. A partir de ellas se calculan las horas y la jornada. | propuesto: `start_time`, `end_time` | |
| **Jornada diurna** | Trabajo entre las 5:00 y las 19:00. Máximo 8 h por día y 48 h por semana. | — | |
| **Jornada nocturna** | Trabajo entre las 19:00 y las 5:00. Máximo 6 h por día y 36 h por semana. | — | |
| **Jornada mixta** | Turno que combina horas diurnas y nocturnas. Máximo 7 h por día y 42 h por semana. Si tiene 3,5 h nocturnas o más, se trata como nocturna. | — | |
| **Hora extra** | Tiempo que pasa del límite de la jornada. Se paga a 1,5 veces la hora ordinaria. | — | sobretiempo |
| **Feriado / día doble** | Feriado de pago obligatorio que se trabaja. Se paga doble. | — | |
| **Salario ordinario** | Pago por las horas o días normales, sin extras. | — | salario base |
| **Planilla** | Pago a las personas en un período y su declaración a la CCSS. | — | nómina |
| **Quincena** | Período de pago de medio mes. | `pay_frequency = 'quincenal'` | |
| **Aguinaldo** | Decimotercer mes obligatorio: suma de lo pagado de diciembre a noviembre, dividida entre 12, que se paga antes del 20 de diciembre. | — | bono navideño |
| **Aguinaldo acumulado** *(reunión)* | Lo que se lleva provisionado de aguinaldo en el período, mes a mes (p. ej. ₡200 000 por mes, entonces en el mes 3 van ₡600 000). | — | |
| **Cargas sociales** | Aportes a la CCSS (patronal y obrero) y póliza de riesgos del INS. La empresa absorbe la parte obrera (DR-023). | — | |
| **Carga laboral %** | Porcentaje que se suma al pago para estimar precios (hoy 27 %). | `labor_burden_pct` | |

## Finanzas

| Término | Definición | Código | Evitar |
|---|---|---|---|
| **Gasto** | Cada recibo o factura que la empresa paga o debe. | `expenses` | |
| **Por pagar / por cobrar** | Lo que la empresa todavía debe, o lo que todavía le deben. Siempre se calcula. | derivado (DR-012, DR-020) | saldo |
| **Préstamo** | Todo lo que la empresa le debe a alguien: un gasto que adelantó un socio, efectivo que depositó un socio o un préstamo de un tercero. | `loans` | aporte (solo cuando se convierte) |
| **Aporte de capital** | Convertir un préstamo de un socio en capital, con el consentimiento de ese socio. | `loan_payments.kind = 'aporte de capital'` | |
| **IVA por apartar** | IVA cobrado menos IVA pagado en un período. Es una ayuda para planificar, no la declaración. | derivado (DR-025) | |
| **Viáticos** | Comida, hospedaje y transporte de un trabajo. *(reunión)*: la comida depende del horario del trabajo (desayuno, almuerzo, cena). | `quote_estimate_costs.kind` | |
| **Desgaste de equipo** | Costo por día de trabajo por usar las máquinas y el vehículo. Se incluye al cotizar. | `equipment_wear_per_day` | mantenimiento de equipo (así lo llama la hoja de Alex) |
| **Consumibles** | Materiales pequeños que se gastan en el trabajo: alambrina, lija, esponjas, químicos. **No se lleva inventario.** | `quote_estimate_costs.kind = 'químicos y materiales'` | |

## Instituciones

| Término | Definición |
|---|---|
| **CCSS / "la Caja"** | Caja Costarricense de Seguro Social. Envía una factura mensual al patrono. |
| **INS** | Instituto Nacional de Seguros. Póliza de riesgos del trabajo. |
| **Hacienda** | Ministerio de Hacienda: IVA, renta y factura electrónica. |
| **IVA** | Impuesto al valor agregado, 13 %. |
| **SICOP** | Plataforma de compras públicas. |
| **SINPE** | Transferencia bancaria inmediata. |
| **OC** | Orden de compra que emite un cliente corporativo. |
| **Contadora** | Contadora externa que declara el IVA y los impuestos. |
