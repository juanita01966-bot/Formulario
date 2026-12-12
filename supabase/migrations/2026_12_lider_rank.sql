-- ============================================================================
-- The Ciprian Company · Líder Rank Migration (2026-12)
-- 100% ADDITIVE & IDEMPOTENT — ZERO DATA LOSS FOR VERCEL / SUPABASE PRODUCTION
-- - NEVER modifies password_hash, password_vault_enc, pin_hash, avatar_url,
--   tag, leader_account_id, or id on any account.
-- - Promotes ONLY AdminCiprian and KevinyKaren from 'admin' -> 'lider'.
--   All other existing 'admin' accounts remain 'admin' (Distribuidor).
-- - Updates dsb_verify_admin_password RPC to accept both 'admin' and 'lider'.
-- - Safely ensures app_settings.process_controls includes authorizedLeaderCreatorIds.
-- ============================================================================

-- 1. Promote ONLY AdminCiprian and KevinyKaren from 'admin' -> 'lider' (idempotent)
update public.dsb_auth
set role = 'lider',
    updated_at = now()
where lower(trim(username)) in ('adminciprian', 'kevinykaren')
  and coalesce(role, 'admin') = 'admin';

-- 2. Update dsb_verify_admin_password RPC so both 'admin' (Distribuidor) and 'lider' (Líder) verify cleanly
create or replace function public.dsb_verify_admin_password(
  p_password text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_auth public.dsb_auth%rowtype;
begin
  select * into v_auth
  from public.dsb_auth
  where id = 'default'
    and coalesce(role, 'admin') in ('admin', 'lider')
    and coalesce(active, true) = true;

  if not found then
    return false;
  end if;

  return public.dsb_verify_secret_hash(p_password, v_auth.password_hash);
end;
$$;

revoke all on function public.dsb_verify_admin_password(text) from anon, authenticated, public;
grant execute on function public.dsb_verify_admin_password(text) to service_role;

-- 3. Additively initialize authorizedLeaderCreatorIds inside app_settings.process_controls ONLY if absent
update public.app_settings
set process_controls = coalesce(process_controls, '{}'::jsonb) || '{"authorizedLeaderCreatorIds":[]}'::jsonb
where not (coalesce(process_controls, '{}'::jsonb) ? 'authorizedLeaderCreatorIds');
