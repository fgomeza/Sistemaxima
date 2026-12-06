// The deployed build's id, built once per build. UpdateRoot asks for it when the app comes back.
export const dynamic = 'force-static';

export function GET() {
  return Response.json({ build: process.env.APP_BUILD_ID });
}
