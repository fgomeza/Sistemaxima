import { apiRoute, idParam } from '@/server/api';
import { getJobDetailView } from '@/server/views/jobs';

export const GET = apiRoute(idParam, ({ id }) => getJobDetailView(id));
