import { z } from 'zod';
import { reportPeriod } from '@/lib/report-period';
import { apiRoute } from '@/server/api';
import { getPayrollView } from '@/server/views/payroll';

// Q2.0: any range works; reportPeriod validates and fills in the current month.
export const GET = apiRoute(z.record(z.string(), z.string()), (sp) => getPayrollView(reportPeriod(sp)));
