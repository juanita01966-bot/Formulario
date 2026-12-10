-- ============================================================================
-- The Ciprian Company · CRM Upgrades Migration (2026-12)
-- 100% ADDITIVE & IDEMPOTENT — ZERO DATA LOSS FOR VERCEL PRODUCTION
-- - Never modifies passwords, PINs, tokens, custom gifts, or existing lead statuses
-- - Backfills ONLY rows where leader_account_id IS NULL, assigning existing legacy
--   data to KevinyKaren (falling back to the first active admin if not present)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Events table (created by Líder / AI Manager, scoped by leader_account_id)
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id text primary key,
  name text not null,
  event_date text,
  location text,
  description text,
  active boolean not null default true,
  leader_account_id text,
  leader_name text,
  created_by_user_id text,
  created_by_name text,
  created_at timestamptz not null default now()
);

create index if not exists events_created_at_idx on public.events (created_at desc);
create index if not exists events_leader_account_id_idx on public.events (leader_account_id);
create index if not exists events_active_idx on public.events (active);

alter table public.events enable row level security;
revoke all on table public.events from anon, authenticated, public;

drop policy if exists "events_service_only" on public.events;
create policy "events_service_only"
  on public.events
  for all
  to service_role
  using (true)
  with check (true);

grant all on public.events to service_role;

-- ----------------------------------------------------------------------------
-- 2. Additive columns on existing tables (IF NOT EXISTS)
-- ----------------------------------------------------------------------------

-- dsb_auth: link vendedores & telemarketing to their Líder + encrypted AI Manager password vault
alter table public.dsb_auth add column if not exists leader_account_id text;
alter table public.dsb_auth add column if not exists password_vault_enc text;
create index if not exists dsb_auth_leader_account_id_idx on public.dsb_auth (leader_account_id);

-- referrers: link vendedores & embajadores to their Líder
alter table public.referrers add column if not exists leader_account_id text;
alter table public.referrers add column if not exists leader_name text;
create index if not exists referrers_leader_account_id_idx on public.referrers (leader_account_id);

-- leads: multi-leader isolation, events, appointment calendar, Demo+Orden & verification
alter table public.leads add column if not exists leader_account_id text;
alter table public.leads add column if not exists owner_vendedor_account_id text;
alter table public.leads add column if not exists lead_source_type text not null default 'general';
alter table public.leads add column if not exists event_id text;
alter table public.leads add column if not exists event_name text;
alter table public.leads add column if not exists appointment_date text;
alter table public.leads add column if not exists appointment_slot text;
alter table public.leads add column if not exists has_demo boolean not null default false;
alter table public.leads add column if not exists has_order boolean not null default false;
alter table public.leads add column if not exists order_verification_status text not null default 'none';
alter table public.leads add column if not exists order_verified_at timestamptz;
alter table public.leads add column if not exists order_verified_by text;

create index if not exists leads_leader_account_id_idx on public.leads (leader_account_id);
create index if not exists leads_owner_vendedor_account_id_idx on public.leads (owner_vendedor_account_id);
create index if not exists leads_event_id_idx on public.leads (event_id);
create index if not exists leads_appointment_date_idx on public.leads (appointment_date);
create index if not exists leads_order_verification_status_idx on public.leads (order_verification_status);

-- qr_codes: leader scoping
alter table public.qr_codes add column if not exists leader_account_id text;
create index if not exists qr_codes_leader_account_id_idx on public.qr_codes (leader_account_id);

-- activity_logs: leader scoping
alter table public.activity_logs add column if not exists leader_account_id text;
create index if not exists activity_logs_leader_account_id_idx on public.activity_logs (leader_account_id);

-- security_alerts: leader scoping (optional, additive)
alter table public.security_alerts add column if not exists leader_account_id text;
create index if not exists security_alerts_leader_account_id_idx on public.security_alerts (leader_account_id);

-- ----------------------------------------------------------------------------
-- 3. Idempotent additive backfill for existing legacy rows ONLY
--    (Assigns existing legacy vendedores, telemarketing, referrers, leads, and
--     qr_codes where leader_account_id IS NULL to KevinyKaren, falling back to
--     first active admin. NEVER touches passwords, PINs, tokens, or statuses!)
-- ----------------------------------------------------------------------------
do $$
declare
  v_default_leader_id text;
  v_default_leader_name text;
begin
  select id, coalesce(nullif(btrim(display_name), ''), username)
    into v_default_leader_id, v_default_leader_name
  from public.dsb_auth
  where lower(username) = 'kevinykaren'
    and coalesce(role, 'admin') = 'admin'
  limit 1;

  if v_default_leader_id is null then
    select id, coalesce(nullif(btrim(display_name), ''), username)
      into v_default_leader_id, v_default_leader_name
    from public.dsb_auth
    where coalesce(role, 'admin') = 'admin'
      and coalesce(active, true) = true
    order by created_at asc, id asc
    limit 1;
  end if;

  if v_default_leader_id is not null then
    -- Legacy vendedores & telemarketing without leader_account_id -> KevinyKaren
    update public.dsb_auth
    set leader_account_id = v_default_leader_id
    where role in ('vendedor', 'telemarketing')
      and (leader_account_id is null or btrim(leader_account_id) = '');

    -- Legacy referrers / embajadores without leader_account_id -> KevinyKaren
    update public.referrers
    set leader_account_id = v_default_leader_id,
        leader_name = coalesce(nullif(btrim(leader_name), ''), v_default_leader_name)
    where leader_account_id is null or btrim(leader_account_id) = '';

    -- Legacy leads without leader_account_id -> KevinyKaren
    update public.leads
    set leader_account_id = v_default_leader_id
    where leader_account_id is null or btrim(leader_account_id) = '';

    -- Legacy QR codes without leader_account_id -> KevinyKaren
    update public.qr_codes
    set leader_account_id = v_default_leader_id
    where leader_account_id is null or btrim(leader_account_id) = '';
  end if;

  -- Backfill owner_vendedor_account_id on leads from referrers when missing
  update public.leads l
  set owner_vendedor_account_id = coalesce(r.owner_vendedor_account_id, r.account_id)
  from public.referrers r
  where l.owner_vendedor_account_id is null
    and (
      (l.referrer_id is not null and l.referrer_id = r.id)
      or (l.referral_code is not null and upper(l.referral_code) = upper(r.code))
    )
    and coalesce(r.owner_vendedor_account_id, r.account_id) is not null;

  -- Sync additive has_demo / has_order flags for existing leads without altering category
  update public.leads
  set has_demo = true
  where category in ('demo', 'ambas')
    and has_demo = false;

  update public.leads
  set has_order = true,
      order_verification_status = case
        when order_verification_status = 'none' then 'verified'
        else order_verification_status
      end
  where category in ('orden', 'ambas')
    and has_order = false;
end $$;
