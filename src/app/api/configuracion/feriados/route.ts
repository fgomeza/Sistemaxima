import { apiRoute, noParams } from '@/server/api';
import { getHolidaysView } from '@/server/views/payroll';

export const GET = apiRoute(noParams, () => getHolidaysView());
