import { z } from 'zod';
import { apiRoute } from '@/server/api';
import { getQuotesView } from '@/server/views/quotes';

export const GET = apiRoute(z.object({ q: z.string().max(100).optional() }), ({ q }) => getQuotesView(q));
