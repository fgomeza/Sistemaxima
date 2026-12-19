import { authRouteHandlers } from '@/server/auth/route';

// Neon Auth's endpoints under the app's own origin (ADR 0003); 404 on Supabase. Resolved per
// request so the build needs no Neon settings.
type Context = { params: Promise<{ path: string[] }> };

export const GET = (request: Request, context: Context) => authRouteHandlers().GET(request, context);
export const POST = (request: Request, context: Context) => authRouteHandlers().POST(request, context);
export const PUT = (request: Request, context: Context) => authRouteHandlers().PUT(request, context);
export const DELETE = (request: Request, context: Context) => authRouteHandlers().DELETE(request, context);
export const PATCH = (request: Request, context: Context) => authRouteHandlers().PATCH(request, context);
