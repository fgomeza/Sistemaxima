import { apiRoute, idParam } from '@/server/api';
import { getPersonView } from '@/server/views/directory';

export const GET = apiRoute(idParam, ({ id }) => getPersonView(id));
