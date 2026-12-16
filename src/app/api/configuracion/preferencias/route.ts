import { apiRoute, noParams } from '@/server/api';
import { getPreferencesView } from '@/server/views/home';

export const GET = apiRoute(noParams, () => getPreferencesView());
