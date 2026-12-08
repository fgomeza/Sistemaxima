import { apiRoute, idParam } from '@/server/api';
import { getClientView } from '@/server/views/directory';

export const GET = apiRoute(idParam, ({ id }) => getClientView(id));
