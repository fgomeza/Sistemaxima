import { apiRoute, noParams } from '@/server/api';
import { getNewJobView } from '@/server/views/jobs';

export const GET = apiRoute(noParams, () => getNewJobView());
