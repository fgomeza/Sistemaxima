import { apiRoute, noParams } from '@/server/api';
import { getPayrollSettingsView } from '@/server/views/payroll';

export const GET = apiRoute(noParams, () => getPayrollSettingsView());
