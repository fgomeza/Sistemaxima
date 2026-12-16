import { apiRoute, noParams } from '@/server/api';
import { getNewQuoteView } from '@/server/views/quotes';

export const GET = apiRoute(noParams, () => getNewQuoteView());
