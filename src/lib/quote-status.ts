// S-010 quote statuses, shared by client screens. Plain module (client boundary).

export const QUOTE_STATUS_TONE: Record<string, 'slate' | 'blue' | 'green' | 'red' | 'violet'> = {
  borrador: 'slate',
  enviada: 'blue',
  aceptada: 'green',
  rechazada: 'red',
  reemplazada: 'violet',
};

/** Q8.9: data and lines change only while the quote is borrador or enviada. */
export const isQuoteEditable = (status: string) => status === 'borrador' || status === 'enviada';

/** R28 / Q8.2: a job can be created while the quote is open or already accepted. */
export const canCreateJobFromQuote = (status: string) => isQuoteEditable(status) || status === 'aceptada';
