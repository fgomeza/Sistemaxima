import { apiRoute, noParams } from '@/server/api';
import { getRatesView } from '@/server/views/payroll';

export const GET = apiRoute(noParams, () => getRatesView());
