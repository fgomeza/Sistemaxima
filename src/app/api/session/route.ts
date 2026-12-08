import { apiRoute, noParams } from '@/server/api';
import { getSessionView } from '@/server/views/home';

export const GET = apiRoute(noParams, () => getSessionView());
