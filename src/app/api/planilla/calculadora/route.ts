import { apiRoute, noParams } from '@/server/api';
import { getCalculatorView } from '@/server/views/payroll';

export const GET = apiRoute(noParams, () => getCalculatorView());
