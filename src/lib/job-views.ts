// Trabajos list filters (S-014), shared by the screen and its API route.
export const JOB_VIEWS = {
  proximos: 'Próximos',
  pasados: 'Últimos 60 días',
  todos: 'Todos',
} as const;

export type JobView = keyof typeof JOB_VIEWS;

export function parseJobView(value: string | null | undefined): JobView {
  return value && value in JOB_VIEWS ? (value as JobView) : 'proximos';
}
