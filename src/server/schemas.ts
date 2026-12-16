// Zod schemas for every form input (AGENTS.md). Messages are in Spanish (UI language).
import { z } from 'zod';
import { isValidDate } from '@/domain/dates';

const required = (label: string) => z.string({ error: `${label} es obligatorio.` }).min(1, `${label} es obligatorio.`);
const optionalText = z.string().max(2000).optional().transform((v) => v ?? null);
const date = (label: string) =>
  required(label).refine(isValidDate, `${label} no es una fecha válida.`);
const optionalDate = z
  .string()
  .refine(isValidDate, 'Fecha no válida.')
  .optional()
  .transform((v) => v ?? null);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora no válida (HH:MM).');
const checkbox = z
  .enum(['on', 'true', 'false'])
  .optional()
  .transform((v) => v === 'on' || v === 'true');
const money = (label: string) =>
  z.coerce.number({ error: `${label} debe ser un número.` }).min(0, `${label} no puede ser negativo.`).max(999_999_999_999);
export const currency = z.enum(['CRC', 'USD'], { error: 'Moneda no válida.' });
export const uuid = z.uuid({ error: 'Selección no válida.' });

export const companySchema = z.object({
  legal_name: required('El nombre legal'),
  trade_name: optionalText,
  legal_id: optionalText,
  notes: optionalText,
});

export const personSchema = z.object({
  full_name: required('El nombre'),
  short_name: optionalText,
  email: z.email('Correo no válido.').optional().transform((v) => v?.toLowerCase() ?? null),
  phone: optionalText,
  is_active: checkbox,
  notes: optionalText,
});

export const employmentSchema = z
  .object({
    person_id: uuid,
    start_date: date('La fecha de inicio'),
    end_date: optionalDate,
    daily_rate: money('La tarifa diaria'),
    currency,
    hours_per_day: z.coerce.number().gt(0, 'Debe ser mayor que 0.').max(12, 'Máximo 12 horas.'),
    fixed_days_per_week: z.coerce.number().int().min(1).max(7).optional().transform((v) => v ?? null),
    pay_frequency: z.enum(['mensual', 'quincenal']),
    ccss_insured: checkbox,
    ins_insured: checkbox,
    rest_weekday: z.coerce.number().int().min(0).max(6).optional().transform((v) => v ?? null),
    notes: optionalText,
  })
  .refine((v) => !v.end_date || v.end_date >= v.start_date, {
    path: ['end_date'],
    message: 'La fecha final no puede ser anterior al inicio.',
  });

export const closeEmploymentSchema = z.object({
  id: uuid,
  end_date: date('La fecha final'),
});

export const clientSchema = z.object({
  name: required('El nombre'),
  kind: z.enum(['Cliente', 'Intermediario']),
  legal_id: optionalText,
  contact_name: optionalText,
  email: z.email('Correo no válido.').optional().transform((v) => v ?? null),
  phone: optionalText,
  is_active: checkbox,
  notes: optionalText,
});

export const jobSchema = z
  .object({
    client_id: uuid,
    end_client_id: uuid.optional().transform((v) => v ?? null),
    title: required('El título'),
    description: optionalText,
    status: z.enum(['programado', 'realizado', 'cancelado']),
    scheduled_date: date('La fecha'),
    start_time: time.optional().transform((v) => v ?? null),
    amount: money('El monto').optional().transform((v) => v ?? null),
    currency,
    notes: optionalText,
  })
  .refine((v) => v.end_client_id !== v.client_id, {
    path: ['end_client_id'],
    message: 'El cliente final no puede ser el mismo cliente.',
  });

export const crewMemberSchema = z.object({
  job_id: uuid,
  person_id: uuid,
});

/** One shift row of the "registrar horas" form. */
export const timeEntryRowSchema = z
  .object({
    person_id: uuid,
    start_time: time.nullable(),
    end_time: time.nullable(),
    break_minutes: z.coerce.number().int().min(0).max(720),
    hours: z.coerce.number().gt(0).max(24).nullable(),
    is_make_up: z.boolean(),
    notes: z.string().max(2000).nullable(),
  })
  .refine(
    (r) =>
      (r.start_time !== null && r.end_time !== null && r.start_time !== r.end_time && r.hours === null) ||
      (r.start_time === null && r.end_time === null && r.hours !== null),
    { message: 'Pon entrada y salida (distintas), o solo el total de horas.' },
  );

export const timeEntriesSchema = z.object({
  work_date: date('La fecha'),
  job_id: uuid.nullable(),
  rows: z.array(timeEntryRowSchema).min(1, 'Elige al menos una persona.'),
});

export const timeEntryUpdateSchema = z.object({
  id: uuid,
  work_date: date('La fecha'),
  job_id: uuid.optional().transform((v) => v ?? null),
  start_time: time.optional().transform((v) => v ?? null),
  end_time: time.optional().transform((v) => v ?? null),
  break_minutes: z.coerce.number().int().min(0).max(720).default(0),
  hours: z.coerce.number().gt(0).max(24).optional().transform((v) => v ?? null),
  is_make_up: checkbox,
  notes: optionalText,
});

export const holidaySchema = z.object({
  holiday_date: date('La fecha'),
  name: required('El nombre'),
  is_mandatory_paid: checkbox,
});

export const payrollRateSchema = z
  .object({
    name: required('El nombre'),
    payer: z.enum(['patronal', 'obrera', 'ins']),
    rate_pct: z.coerce.number().min(0).max(100),
    effective_from: date('Desde'),
    effective_to: optionalDate,
    notes: optionalText,
  })
  .refine((v) => !v.effective_to || v.effective_to >= v.effective_from, {
    path: ['effective_to'],
    message: '"Hasta" no puede ser anterior a "Desde".',
  });

const positiveHours = z.coerce.number().gt(0).max(24);
export const payrollSettingsSchema = z.object({
  effective_from: date('Vigente desde'),
  night_start: time,
  night_end: time,
  mixed_to_night_threshold_hours: positiveHours,
  daily_limit_diurna_hours: positiveHours,
  daily_limit_mixta_hours: positiveHours,
  daily_limit_nocturna_hours: positiveHours,
  weekly_limit_diurna_hours: z.coerce.number().gt(0).max(168),
  weekly_limit_mixta_hours: z.coerce.number().gt(0).max(168),
  weekly_limit_nocturna_hours: z.coerce.number().gt(0).max(168),
  overtime_multiplier: z.coerce.number().min(1).max(5),
  holiday_multiplier: z.coerce.number().min(1).max(5),
  holiday_overtime_multiplier: z.coerce.number().min(1).max(5),
  rest_day_multiplier: z.coerce.number().min(1).max(5),
  hourly_rate_basis: z.enum(['contrato', 'jornada']),
  notes: optionalText,
});

export const reportParamsSchema = z.object({
  desde: z.string().refine(isValidDate).optional(),
  hasta: z.string().refine(isValidDate).optional(),
  persona: uuid.optional(),
});

// S-010 client quotes.
export const quoteSchema = z
  .object({
    client_id: uuid,
    end_client_id: uuid.optional().transform((v) => v ?? null),
    contact_name: optionalText,
    quote_date: date('La fecha'),
    valid_until: optionalDate,
    currency,
    vat_rate: z.coerce.number({ error: 'El IVA debe ser un número.' }).min(0).max(100),
    description: optionalText,
    terms: optionalText,
    follow_up_date: optionalDate,
  })
  .refine((v) => v.end_client_id !== v.client_id, {
    path: ['end_client_id'],
    message: 'El cliente final no puede ser el mismo cliente.',
  })
  .refine((v) => !v.valid_until || v.valid_until >= v.quote_date, {
    path: ['valid_until'],
    message: '"Válida hasta" no puede ser anterior a la fecha.',
  });

/** Lines of a quote, saved together in their order. unit_price is negative on a discount line. */
export const quoteItemsSchema = z
  .array(
    z.object({
      description: z.string().trim().min(1, 'Cada línea necesita una descripción.').max(2000),
      quantity: z.coerce.number().gt(0, 'La cantidad debe ser mayor que 0.').max(99_999_999),
      unit: z.string().trim().max(50).nullable(),
      unit_price: z.coerce.number().min(-999_999_999_999).max(999_999_999_999),
    }),
  )
  .max(100);

// 'aceptada' is set only by acceptQuote, which also creates the job (R28).
export const quoteStatusSchema = z.enum(['borrador', 'enviada', 'rechazada']);

/** R28: the visit created when a quote is accepted. */
export const acceptQuoteSchema = z.object({
  scheduled_date: date('La fecha'),
  start_time: time.optional().transform((v) => v ?? null),
  amount: money('El monto').optional().transform((v) => v ?? null),
});

// Q9.4: the user's own preferences (Configuración → Mis preferencias).
export const userSettingsSchema = z.object({
  time_format: z.enum(['24h', '12h'], { error: 'Formato no válido.' }),
});
