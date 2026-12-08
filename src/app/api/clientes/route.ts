import { z } from 'zod';
import { apiRoute } from '@/server/api';
import { getClientsView } from '@/server/views/directory';

export const GET = apiRoute(z.object({ q: z.string().max(100).optional() }), ({ q }) => getClientsView(q));
