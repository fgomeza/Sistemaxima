import { apiRoute, noParams } from '@/server/api';
import { getCompanyView } from '@/server/views/directory';

export const GET = apiRoute(noParams, () => getCompanyView());
