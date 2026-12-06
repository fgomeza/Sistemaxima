# Visión de Sistemaxima

## El problema

Innovaxima S.A. tiene 4 socios con el mismo peso (25 % cada uno) y entre 2 y 5 trabajadores de campo. Hoy se administra con:

- un grupo de WhatsApp, donde se cotiza, se coordina, se aprueba y se cobra;
- archivos de Excel para la hoja de precios y para gastos contra ganancias (desactualizados y poco confiables);
- carpetas con las ofertas, donde cuesta encontrar la correcta;
- hojas de horas en papel y la memoria de cada socio.

Por eso:

- No se sabe cuánto deja cada trabajo después de salarios, comida, químicos, cursos y transporte.
- Las horas no se registran bien. Las extras, los feriados y el trabajo nocturno se pagan, pero no se le cobran al cliente, y no se puede calcular el costo real de la CCSS por hora.
- Se olvidan tareas que se repiten (descargar la factura de la CCSS, renovar cursos), y eso genera estrés: "estamos aquí apagando el incendio pensando *tengo que hacer esto*".
- Los cobros pendientes preocupan todo el tiempo, y la planilla muchas veces se paga con "lo que se espera del trabajo X".

## El objetivo

Un solo lugar donde los socios:

1. registran lo que pasa (trabajos, cuadrillas, horas, gastos, cobros, cotizaciones);
2. ven lo que ya se puede calcular sin hacerlo a mano (lo que se debe cobrar y pagar, el IVA por apartar, el resultado de cada trabajo, el aguinaldo acumulado);
3. reciben un aviso de lo que vence (cursos, obligaciones mensuales, cotizaciones por seguir).

## Usuarios y roles

| Rol | Quiénes | Acceso |
|---|---|---|
| `founder` (socio) | María (Secretaria), Mayu (Fiscal), Alex (Presidente), Fran (Tesorero) | Todo |
| `worker` (trabajador) | Trabajadores de campo (p. ej. Arlis) | Al inicio, nada. Después, solo sus propias horas, trabajos y capacitaciones. **Nunca** salarios ajenos ni finanzas. |

Quién usa más cada parte:

- **María**: cotizaciones, facturas, cobros e impuestos con la contadora.
- **Mayu**: planilla de la CCSS, el INS y los contratos de los trabajadores.
- **Alex**: costos, precios, cuadrillas y equipo.
- **Fran**: la parte técnica.

## Principios

1. **Una función existe solo si una necesidad real la justifica.** Esto viene del handoff y vale para todo lo demás.
2. **Simple para quien llega cansado del trabajo.** Se elige de una lista en vez de escribir, se proponen valores por defecto y se piden pocos campos. Si algo agrega más administración de la que ahorra, no va (lo dijo Alex en la reunión, 06:44–08:04).
3. **Primero el teléfono** para registrar datos. El escritorio es para revisar y armar cotizaciones.
4. **Datos estructurados, no documentos.** Los PDFs se generan cuando se piden y no se guardan.
5. **Lo derivado se calcula, no se guarda.**
6. **Avisar, no bloquear.** Por ejemplo, un trabajador sin el curso que pide el cliente genera una advertencia, no un bloqueo.

## Lo que no se va a hacer

- Contabilidad completa. La contadora declara; la app es una ayuda para planificar.
- Facturación electrónica. Se hace en Facturele y la app solo registra las facturas.
- Inventario de consumibles pequeños (alambrina, lija, esponjas).
- Flujos de aprobación entre socios, listas de tareas y un calendario de citas (rechazados en el handoff; los recordatorios y el calendario de visitas se discuten en [preguntas-y-supuestos](preguntas-y-supuestos.md)).
- Adjuntar archivos en general.
- El sitio web de marketing de Limpieza Máxima, que es otro proyecto.
