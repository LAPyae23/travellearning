-- Existing profiles, telemetry and admin_emails SELECT policies call this helper.
-- Read current server-managed identity data so revoked roles do not survive in old JWTs.
begin;
revoke insert, update, delete, truncate on public.admin_emails from public, anon, authenticated;

create or replace function public.is_app_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and (
        u.raw_app_meta_data ->> 'role' = 'admin'
        or (u.email_confirmed_at is not null and exists (
          select 1 from public.admin_emails a where lower(a.email) = lower(u.email)
        ))
      )
  );
$$;
revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

-- A new RPC fails closed on installations still using the original helper.
create or replace function public.can_export_telemetry(account_id uuid)
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select auth.uid() = account_id and public.is_app_admin();
$$;
revoke all on function public.can_export_telemetry(uuid) from public, anon;
grant execute on function public.can_export_telemetry(uuid) to authenticated;
commit;
