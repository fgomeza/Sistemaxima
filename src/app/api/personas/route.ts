import { apiRoute, noParams } from '@/server/api';
import { getPeopleView } from '@/server/views/directory';

export const GET = apiRoute(noParams, () => getPeopleView());
