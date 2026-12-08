import { apiRoute, idParam } from '@/server/api';
import { getEntryView } from '@/server/views/hours';

export const GET = apiRoute(idParam, ({ id }) => getEntryView(id));
