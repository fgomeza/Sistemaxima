# Módulo: Reportes de servicio (con fotos)

> Estado: **aprobado por Fran (2026-12-15)**, con fotos, en contra del rechazo del handoff ("site-visit checklists, report-sent tracking, photo permissions") y como **excepción a AR-003**. El diseño de abajo es *candidate*: **no se construye** hasta responder Q8.4–Q8.8. Origen: R31 de la [reunión del 7 dic](../requisitos-reunion-2026-12-07.md).

## Para qué

Después de cada servicio se le envía al cliente un reporte con fotos de antes y después. Hoy se arma en otra herramienta a partir de una plantilla por cliente, y esa plantilla no se puede duplicar. La app debería:

1. guardar **plantillas** de reporte (p. ej. "Inspección de campanas – cliente X") con sus apartados;
2. **duplicar** una plantilla para crear otra;
3. crear un **reporte** de un trabajo a partir de una plantilla, con los apartados ya llenos con los datos del cliente y del trabajo;
4. adjuntar **fotos** (antes y después) y generar un **PDF** con 6 fotos por página (3 × 2).

## Propuesta de esquema (delta)

```
report_templates (name, client_id null, notes)
report_template_sections (template_id, position int, title,
                          kind 'datos_cliente'|'texto'|'fotos',
                          default_text null)
service_reports (job_id, template_id null, report_date, status 'borrador'|'listo', notes)
service_report_sections (report_id, position, title, kind, body null)
service_report_photos (report_id, section_id null, storage_path, caption null,
                       moment 'antes'|'después'|null, position int)
```

- Los **apartados se copian** de la plantilla al reporte cuando este se crea. Así, si después se cambia la plantilla, los reportes viejos no cambian.
- **Duplicar plantilla** copia la plantilla y sus apartados con un nombre nuevo.
- El apartado `datos_cliente` no guarda texto: muestra el cliente, el contacto, la dirección y la frecuencia, y se calcula al generar el PDF (los datos derivados no se guardan).
- Como todas las tablas: `id uuid`, `created_at`, `updated_at`, RLS solo para socios desde la primera migración y `grant … to authenticated`.

## Fotos (excepción a AR-003)

- Un bucket **privado** de Supabase Storage, `service-report-photos`, con políticas solo para socios. Se accede con URLs firmadas de corta duración.
- Antes de subirlas, el navegador las reduce (p. ej. lado mayor de 1600 px y JPEG), para no pasarse del plan gratuito (handoff: costo de ≈ $0–25 al mes).
- Hay un límite por reporte (Q8.6).
- Si se borra un reporte, se borran sus fotos.

## PDF

- Se **genera cuando se pide**, igual que el de las cotizaciones (AR-005), y **no se guarda** (Q8.8).
- Lleva el membrete de la empresa, los apartados en orden y las fotos en una cuadrícula de 3 × 2 por página, con su leyenda.

## Lo que no incluye

- No lleva la cuenta de si el reporte "se envió" (eso siguió rechazado).
- No incluye checklists de visita ni permisos de fotos del cliente.

## Pendiente (ver Ronda 8 en [preguntas-y-supuestos](../preguntas-y-supuestos.md))

Q8.4 los 7 apartados de la plantilla real · Q8.5 plantilla por cliente o por tipo de servicio · Q8.6 límite de fotos · Q8.7 quién ve los reportes · Q8.8 PDF generado o guardado.
