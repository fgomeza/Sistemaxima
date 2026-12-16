import { apiRoute, idParam } from '@/server/api';
import { getQuoteView } from '@/server/views/quotes';

export const GET = apiRoute(idParam, ({ id }) => getQuoteView(id));
