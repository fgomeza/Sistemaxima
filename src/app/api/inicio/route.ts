import { apiRoute, noParams } from '@/server/api';
import { getHomeView } from '@/server/views/home';

export const GET = apiRoute(noParams, () => getHomeView());
