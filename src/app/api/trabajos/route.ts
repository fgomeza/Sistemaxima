import { z } from 'zod';
import { parseJobView } from '@/lib/job-views';
import { apiRoute } from '@/server/api';
import { getJobsView } from '@/server/views/jobs';

export const GET = apiRoute(z.object({ vista: z.string().optional() }), ({ vista }) => getJobsView(parseJobView(vista)));
