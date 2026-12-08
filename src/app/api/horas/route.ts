import { z } from 'zod';
import { isValidDate } from '@/domain/dates';
import { apiRoute } from '@/server/api';
import { getHoursView } from '@/server/views/hours';

export const GET = apiRoute(z.object({ fecha: z.string().refine(isValidDate) }), ({ fecha }) => getHoursView(fecha));
