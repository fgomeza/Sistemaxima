-- Neon only (ADR 0003): load pg_session_jwt when each connection starts.
--
-- On Neon, auth.uid() comes from the pg_session_jwt library, which also defines the
-- request.jwt.claims setting. Postgres loads the library on the first auth.uid() call. On a new
-- connection, the Data API sets the claims before that, and loading the library then drops them:
-- the first request on every new connection ran with no user (auth.uid() null, is_founder() false).
-- After each scale-to-zero, a founder's first screens came back empty or "sin acceso" (it failed
-- closed). A login event trigger loads the library first.
--
-- Supabase has no pg_session_jwt (its auth.uid() is plain SQL): this migration does nothing there.
do $migration$
begin
  if not exists (select from pg_extension where extname = 'pg_session_jwt') then
    return;
  end if;

  create schema if not exists app_meta;

  -- Never lets an error through: a failing login trigger would block every connection.
  create or replace function app_meta.load_session_jwt()
  returns event_trigger
  language plpgsql
  security definer
  set search_path = ''
  as $fn$
  begin
    perform auth.uid();
  exception when others then
    null;
  end;
  $fn$;

  create event trigger load_session_jwt on login execute function app_meta.load_session_jwt();
end;
$migration$;
