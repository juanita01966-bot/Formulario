-- ============================================================================
-- The Ciprian Company · Métricas Cipriano
-- Esquema completo para Supabase (PostgreSQL + pgcrypto + RLS + RPCs DSB)
-- Ejecutar completo en: Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Configuración general de la campaña y estética
-- ----------------------------------------------------------------------------
create table if not exists public.app_settings (
  id text primary key default 'default',
  advisor_name text not null default 'Jose Miguel Ciprian',
  host_title text not null default 'The Ciprian Company',
  brand_subtitle text not null default 'The Ciprian Company · Show de Cocina',
  default_ticket_amount numeric not null default 2792,
  require_pin boolean not null default false,
  pin_code text not null default '2026',
  gift_theme text not null default 'autumn',
  custom_box_color text not null default '#C88A2B',
  showcase_style text not null default 'luminous-gold',
  randomize_gifts boolean not null default true,
  referral_prize_rule jsonb not null default '{"prizeName":"Premio Embajador Royal Prestige","metric":"leads","targetCount":5,"maxWinners":3,"pointsPerLead":1,"pointsPerCita":3,"pointsPerDemo":5,"pointsPerOrden":10}'::jsonb,
  process_controls jsonb not null default '{"publicFormEnabled":true,"publicFormDisabledTitle":"Experiencia en Pausa Temporal","publicFormDisabledMessage":"Estamos preparando una nueva edición del Show de Cocina Royal Prestige. Vuelve muy pronto.","welcomeVideoEnabled":true,"qualificationQuizEnabled":true,"giftRevealEnabled":true,"clientGuardEnabled":true,"authorizedLeaderCreatorIds":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_settings add column if not exists gift_theme text not null default 'autumn';
alter table public.app_settings add column if not exists custom_box_color text not null default '#C88A2B';
alter table public.app_settings add column if not exists showcase_style text not null default 'luminous-gold';
alter table public.app_settings add column if not exists randomize_gifts boolean not null default true;
alter table public.app_settings add column if not exists referral_prize_rule jsonb not null default '{"prizeName":"Premio Embajador Royal Prestige","metric":"leads","targetCount":5,"maxWinners":3,"pointsPerLead":1,"pointsPerCita":3,"pointsPerDemo":5,"pointsPerOrden":10}'::jsonb;
alter table public.app_settings add column if not exists process_controls jsonb not null default '{"publicFormEnabled":true,"publicFormDisabledTitle":"Experiencia en Pausa Temporal","publicFormDisabledMessage":"Estamos preparando una nueva edición del Show de Cocina Royal Prestige. Vuelve muy pronto.","welcomeVideoEnabled":true,"qualificationQuizEnabled":true,"giftRevealEnabled":true,"clientGuardEnabled":true,"authorizedLeaderCreatorIds":[]}'::jsonb;

-- ----------------------------------------------------------------------------
-- 2. Catálogo de obsequios exclusivos
-- ----------------------------------------------------------------------------
create table if not exists public.gifts (
  id text primary key,
  name text not null,
  subtitle text not null default '',
  usage_tip text not null default '',
  tag text not null default '',
  visual_key text not null default 'cutlery',
  custom_image_url text,
  accent_color text not null default '#C88A2B',
  active boolean not null default true,
  stock_label text not null default 'Disponible',
  probability numeric not null default 11.1,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.gifts add column if not exists usage_tip text not null default '';
alter table public.gifts add column if not exists custom_image_url text;
alter table public.gifts add column if not exists probability numeric not null default 11.1;

create index if not exists gifts_sort_order_idx on public.gifts (sort_order asc, created_at asc);

-- ----------------------------------------------------------------------------
-- 3. Prospectos y respuestas de cualificación Royal Prestige
-- ----------------------------------------------------------------------------
create table if not exists public.leads (
  id text primary key,
  name text not null,
  phone text not null,
  address text not null default '',
  accepted_terms boolean not null default true,
  gift_id text,
  gift_name text,
  gift_visual_key text,
  claim_code text not null,
  called boolean not null default false,
  called_at timestamptz,
  call_outcome text not null default 'pending',
  called_by text,
  scheduled_at timestamptz,
  category text not null default 'none',
  order_amount numeric,
  notes text not null default '',
  qualification jsonb,
  promo_code_invalidated boolean not null default false,
  promo_code_invalidated_at timestamptz,
  seller_locked boolean not null default false,
  seller_confirmed_at timestamptz,
  seller_confirmed_by text,
  referral_code text,
  referrer_id text,
  referrer_name text,
  leader_account_id text,
  owner_vendedor_account_id text,
  lead_source_type text not null default 'general',
  event_id text,
  event_name text,
  appointment_date text,
  appointment_slot text,
  has_demo boolean not null default false,
  has_order boolean not null default false,
  order_verification_status text not null default 'none',
  order_verified_at timestamptz,
  order_verified_by text,
  created_at timestamptz not null default now()
);

alter table public.leads add column if not exists promo_code_invalidated boolean not null default false;
alter table public.leads add column if not exists promo_code_invalidated_at timestamptz;
alter table public.leads add column if not exists referral_code text;
alter table public.leads add column if not exists referrer_id text;
alter table public.leads add column if not exists referrer_name text;
alter table public.leads add column if not exists call_outcome text not null default 'pending';
alter table public.leads add column if not exists called_by text;
alter table public.leads add column if not exists scheduled_at timestamptz;
alter table public.leads add column if not exists seller_locked boolean not null default false;
alter table public.leads add column if not exists seller_confirmed_at timestamptz;
alter table public.leads add column if not exists seller_confirmed_by text;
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

update public.leads
set promo_code_invalidated = true,
    promo_code_invalidated_at = coalesce(promo_code_invalidated_at, called_at, created_at, now())
where category in ('cita', 'demo', 'orden', 'ambas')
  and promo_code_invalidated = false;

update public.leads
set call_outcome = 'scheduled',
    scheduled_at = coalesce(scheduled_at, called_at, created_at, now())
where called = true
  and coalesce(call_outcome, 'pending') = 'pending';

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_referral_code_idx on public.leads (referral_code);
create index if not exists leads_referrer_id_idx on public.leads (referrer_id);
create index if not exists leads_call_outcome_idx on public.leads (call_outcome);
create index if not exists leads_leader_account_id_idx on public.leads (leader_account_id);
create index if not exists leads_owner_vendedor_account_id_idx on public.leads (owner_vendedor_account_id);
create index if not exists leads_event_id_idx on public.leads (event_id);
create index if not exists leads_appointment_date_idx on public.leads (appointment_date);
create index if not exists leads_order_verification_status_idx on public.leads (order_verification_status);

-- ----------------------------------------------------------------------------
-- 4. Bóveda de autenticación 2FA del DSB (acceso exclusivo vía RPC SECURITY DEFINER)
-- ----------------------------------------------------------------------------
create table if not exists public.dsb_auth (
  id text primary key default 'default',
  username text not null,
  display_name text not null default '',
  role text not null default 'admin',
  tag text,
  avatar_url text,
  active boolean not null default true,
  password_hash text not null,
  password_vault_enc text,
  pin_hash text,
  master_hash text default '',
  token_version int not null default 1,
  failed_login_attempts int not null default 0,
  login_locked_until timestamptz,
  failed_pin_attempts int not null default 0,
  pin_locked_until timestamptz,
  failed_master_attempts int not null default 0,
  master_locked_until timestamptz,
  pre_auth_token text,
  pre_auth_expires_at timestamptz,
  session_token text,
  session_expires_at timestamptz,
  security_questions jsonb,
  leader_account_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.dsb_auth add column if not exists role text not null default 'admin';
alter table public.dsb_auth add column if not exists display_name text not null default '';
alter table public.dsb_auth add column if not exists tag text;
alter table public.dsb_auth add column if not exists avatar_url text;
alter table public.dsb_auth add column if not exists active boolean not null default true;
alter table public.dsb_auth add column if not exists token_version int not null default 1;
alter table public.dsb_auth add column if not exists pre_auth_token text;
alter table public.dsb_auth add column if not exists pre_auth_expires_at timestamptz;
alter table public.dsb_auth add column if not exists security_questions jsonb;
alter table public.dsb_auth add column if not exists leader_account_id text;
alter table public.dsb_auth add column if not exists password_vault_enc text;
alter table public.dsb_auth add column if not exists created_at timestamptz not null default now();
alter table public.dsb_auth add column if not exists updated_at timestamptz not null default now();
create index if not exists dsb_auth_leader_account_id_idx on public.dsb_auth (leader_account_id);
alter table public.dsb_auth alter column pin_hash drop not null;
alter table public.dsb_auth alter column master_hash drop not null;
alter table public.dsb_auth alter column master_hash set default '';

-- Migrate any legacy 'caller' role rows to 'telemarketing' (collision-safe)
update public.dsb_auth
set id = 'telemarketing',
    username = 'Telemarketing',
    display_name = case when coalesce(display_name, '') = '' then 'Telemarketing' else display_name end,
    role = 'telemarketing',
    tag = coalesce(nullif(btrim(tag), ''), 'TELEMARKETING'),
    pin_hash = null,
    active = true
where id = 'caller'
  and not exists (
    select 1
    from public.dsb_auth
    where id = 'telemarketing'
       or lower(username) = 'telemarketing'
       or upper(coalesce(tag, '')) = 'TELEMARKETING'
  );

delete from public.dsb_auth where id = 'caller';

update public.dsb_auth
set role = 'telemarketing',
    pin_hash = null
where role = 'caller';

update public.dsb_auth
set display_name = case when id = 'default' then 'Administrador Ciprian' else username end
where coalesce(btrim(display_name), '') = '';

-- Backfill missing tags without colliding with existing tags or other rows in the same batch
with candidates as (
  select
    d.id,
    case
      when d.id = 'default' then 'ADMIN-CIPRIAN'
      else coalesce(nullif(btrim(upper(regexp_replace(d.username, '[^A-Za-z0-9-]+', '-', 'g')), '-'), ''), 'USER')
    end as base_tag,
    row_number() over (
      partition by case
        when d.id = 'default' then 'ADMIN-CIPRIAN'
        else coalesce(nullif(btrim(upper(regexp_replace(d.username, '[^A-Za-z0-9-]+', '-', 'g')), '-'), ''), 'USER')
      end
      order by d.created_at asc, d.id asc
    ) as rn
  from public.dsb_auth d
  where coalesce(btrim(d.tag), '') = ''
)
update public.dsb_auth d
set tag = case
  when c.rn = 1
    and not exists (
      select 1
      from public.dsb_auth o
      where o.id <> d.id
        and upper(coalesce(btrim(o.tag), '')) = c.base_tag
    )
    then c.base_tag
  else c.base_tag || '-' || upper(left(md5(d.id), 4))
end
from candidates c
where d.id = c.id;

create unique index if not exists dsb_auth_username_lower_idx on public.dsb_auth (lower(username));
create unique index if not exists dsb_auth_tag_upper_idx on public.dsb_auth (upper(tag)) where tag is not null and btrim(tag) <> '';

-- ----------------------------------------------------------------------------
-- 4b. Códigos QR del Estudio QR (acceso exclusivo admin / service_role)
-- ----------------------------------------------------------------------------
create table if not exists public.qr_codes (
  id text primary key,
  name text not null,
  target_url text not null,
  style_id text not null default 'classic-gold',
  dot_shape text not null default 'rounded',
  foreground_color text not null default '#22150E',
  background_color text not null default '#FFFDF9',
  include_logo boolean not null default true,
  frame_text text not null default '',
  referral_code text,
  referrer_id text,
  account_id text,
  leader_account_id text,
  created_at timestamptz not null default now()
);

alter table public.qr_codes add column if not exists referral_code text;
alter table public.qr_codes add column if not exists referrer_id text;
alter table public.qr_codes add column if not exists account_id text;
alter table public.qr_codes add column if not exists leader_account_id text;

create index if not exists qr_codes_created_at_idx on public.qr_codes (created_at desc);
create index if not exists qr_codes_account_id_idx on public.qr_codes (account_id);
create index if not exists qr_codes_leader_account_id_idx on public.qr_codes (leader_account_id);

-- ----------------------------------------------------------------------------
-- 4c. Embajadores / Referidos QR (acceso exclusivo admin / service_role)
-- ----------------------------------------------------------------------------
create table if not exists public.referrers (
  id text primary key,
  account_id text,
  partner_type text not null default 'vendedor',
  owner_vendedor_account_id text,
  owner_vendedor_name text,
  owner_vendedor_tag text,
  leader_account_id text,
  leader_name text,
  name text not null,
  code text not null unique,
  emoji text,
  avatar_url text,
  phone text,
  notes text,
  active boolean not null default true,
  visits_count int not null default 0,
  unique_visits_count int not null default 0,
  last_visit_at timestamptz,
  qr_style_id text not null default 'classic-gold',
  created_at timestamptz not null default now()
);

alter table public.referrers add column if not exists account_id text;
alter table public.referrers add column if not exists avatar_url text;
alter table public.referrers add column if not exists partner_type text not null default 'vendedor';
alter table public.referrers add column if not exists owner_vendedor_account_id text;
alter table public.referrers add column if not exists owner_vendedor_name text;
alter table public.referrers add column if not exists owner_vendedor_tag text;
alter table public.referrers add column if not exists leader_account_id text;
alter table public.referrers add column if not exists leader_name text;
alter table public.referrers add column if not exists emoji text;
alter table public.referrers add column if not exists visits_count int not null default 0;
alter table public.referrers add column if not exists unique_visits_count int not null default 0;
alter table public.referrers add column if not exists last_visit_at timestamptz;
alter table public.referrers add column if not exists qr_style_id text not null default 'classic-gold';

create unique index if not exists referrers_code_upper_idx on public.referrers (upper(code));
create index if not exists referrers_created_at_idx on public.referrers (created_at desc);
create index if not exists referrers_account_id_idx on public.referrers (account_id);
create index if not exists referrers_partner_type_idx on public.referrers (partner_type);
create index if not exists referrers_owner_vendedor_account_id_idx on public.referrers (owner_vendedor_account_id);
create index if not exists referrers_leader_account_id_idx on public.referrers (leader_account_id);

-- ----------------------------------------------------------------------------
-- 4d. Registro histórico de visitas a QRs por fecha (acceso exclusivo service_role)
-- ----------------------------------------------------------------------------
create table if not exists public.referral_visits (
  id text primary key,
  referrer_id text,
  referral_code text not null,
  visitor_id text not null,
  visited_at timestamptz not null default now()
);

create index if not exists referral_visits_visited_at_idx on public.referral_visits (visited_at desc);
create index if not exists referral_visits_code_idx on public.referral_visits (referral_code);
create index if not exists referral_visits_referrer_id_idx on public.referral_visits (referrer_id);

-- ----------------------------------------------------------------------------
-- 4e. Centro de Seguridad y Alertas Antifraude (acceso exclusivo service_role)
-- ----------------------------------------------------------------------------
create table if not exists public.security_alerts (
  id text primary key,
  code text not null,
  severity text not null default 'medium',
  category text not null default 'qr_abuse',
  status text not null default 'open',
  title text not null,
  description text not null default '',
  actor_role text not null default 'system',
  actor_name text,
  actor_tag text,
  lead_id text,
  lead_name text,
  claim_code text,
  phone_masked text,
  referral_code text,
  ip_masked text,
  metadata jsonb not null default '{}'::jsonb,
  leader_account_id text,
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

alter table public.security_alerts add column if not exists leader_account_id text;

create index if not exists security_alerts_created_at_idx on public.security_alerts (created_at desc);
create index if not exists security_alerts_status_idx on public.security_alerts (status);
create index if not exists security_alerts_severity_idx on public.security_alerts (severity);
create index if not exists security_alerts_category_idx on public.security_alerts (category);
create index if not exists security_alerts_code_idx on public.security_alerts (code);
create index if not exists security_alerts_lead_id_idx on public.security_alerts (lead_id);
create index if not exists security_alerts_leader_account_id_idx on public.security_alerts (leader_account_id);

-- ----------------------------------------------------------------------------
-- 4f. Registro de Actividad Operativa (acceso exclusivo service_role)
-- ----------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id text primary key,
  action text not null,
  category text not null default 'system',
  actor_role text not null default 'system',
  actor_id text,
  actor_name text not null default 'Sistema',
  actor_username text,
  actor_tag text,
  leader_account_id text,
  summary text not null default '',
  from_state text,
  to_state text,
  target_type text not null default 'system',
  target_id text,
  target_label text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.activity_logs add column if not exists leader_account_id text;

create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_category_idx on public.activity_logs (category);
create index if not exists activity_logs_action_idx on public.activity_logs (action);
create index if not exists activity_logs_actor_role_idx on public.activity_logs (actor_role);
create index if not exists activity_logs_target_id_idx on public.activity_logs (target_id);
create index if not exists activity_logs_leader_account_id_idx on public.activity_logs (leader_account_id);

-- ----------------------------------------------------------------------------
-- 4g. Eventos Operativos (creados por Líder / AI Manager, acceso service_role)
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

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.gifts enable row level security;
alter table public.leads enable row level security;
alter table public.dsb_auth enable row level security;
alter table public.qr_codes enable row level security;
alter table public.referrers enable row level security;
alter table public.referral_visits enable row level security;
alter table public.security_alerts enable row level security;
alter table public.activity_logs enable row level security;
alter table public.events enable row level security;

-- Revocar acceso directo desde cliente a tablas sensibles
revoke all on table public.dsb_auth from anon, authenticated, public;
revoke all on table public.leads from anon, authenticated, public;
revoke all on table public.qr_codes from anon, authenticated, public;
revoke all on table public.referrers from anon, authenticated, public;
revoke all on table public.referral_visits from anon, authenticated, public;
revoke all on table public.security_alerts from anon, authenticated, public;
revoke all on table public.activity_logs from anon, authenticated, public;
revoke all on table public.events from anon, authenticated, public;

drop policy if exists "app_settings_public_access" on public.app_settings;
create policy "app_settings_public_access"
  on public.app_settings
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "gifts_public_access" on public.gifts;
create policy "gifts_public_access"
  on public.gifts
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "leads_public_access" on public.leads;
drop policy if exists "leads_service_only" on public.leads;
create policy "leads_service_only"
  on public.leads
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "dsb_auth_service_only" on public.dsb_auth;
create policy "dsb_auth_service_only"
  on public.dsb_auth
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "qr_codes_service_only" on public.qr_codes;
create policy "qr_codes_service_only"
  on public.qr_codes
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "referrers_service_only" on public.referrers;
create policy "referrers_service_only"
  on public.referrers
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "referral_visits_service_only" on public.referral_visits;
create policy "referral_visits_service_only"
  on public.referral_visits
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "security_alerts_service_only" on public.security_alerts;
create policy "security_alerts_service_only"
  on public.security_alerts
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "activity_logs_service_only" on public.activity_logs;
create policy "activity_logs_service_only"
  on public.activity_logs
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "events_service_only" on public.events;
create policy "events_service_only"
  on public.events
  for all
  to service_role
  using (true)
  with check (true);

grant usage on schema public to anon, authenticated, service_role;
grant select on public.app_settings, public.gifts to anon, authenticated;
grant all on public.app_settings, public.gifts, public.leads, public.dsb_auth, public.qr_codes, public.referrers, public.referral_visits, public.security_alerts, public.activity_logs, public.events to service_role;

-- ----------------------------------------------------------------------------
-- 6. Funciones RPC de seguridad (2FA: Usuario/Clave + PIN Caja Fuerte + Llave Maestra)
-- ----------------------------------------------------------------------------
create or replace function public.dsb_verify_secret_hash(
  p_plain text,
  p_stored_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_salt text;
  v_hex text;
begin
  if p_stored_hash is null or p_stored_hash = '' then
    return false;
  end if;

  if p_stored_hash like 'sha256$%' then
    v_salt := split_part(p_stored_hash, '$', 2);
    v_hex := split_part(p_stored_hash, '$', 3);
    return encode(digest(convert_to(v_salt || ':' || coalesce(p_plain, ''), 'UTF8'), 'sha256'), 'hex') = v_hex;
  end if;

  return p_stored_hash = crypt(coalesce(p_plain, ''), p_stored_hash);
end;
$$;

revoke all on function public.dsb_verify_secret_hash(text, text) from anon, authenticated, public;
grant execute on function public.dsb_verify_secret_hash(text, text) to service_role;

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

create or replace function public.dsb_login_step1(
  p_username text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_auth public.dsb_auth%rowtype;
  v_max_attempts constant int := 5;
  v_remaining int;
  v_retry_secs int;
  v_clean_user text := trim(coalesce(p_username, ''));
  v_user_ok boolean := false;
  v_pass_ok boolean := false;
  v_pre_token text;
begin
  if lower(v_clean_user) = 'admincripian' then
    return jsonb_build_object('ok', false, 'error', 'Credenciales incorrectas.', 'remainingAttempts', 4);
  end if;

  select * into v_auth from public.dsb_auth where lower(username) = lower(v_clean_user);
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Credenciales incorrectas.', 'remainingAttempts', 4);
  end if;

  if coalesce(v_auth.active, true) = false then
    return jsonb_build_object('ok', false, 'error', 'Cuenta desactivada. Contacta al administrador.');
  end if;

  if v_auth.login_locked_until is not null and v_auth.login_locked_until > now() then
    v_retry_secs := greatest(1, ceil(extract(epoch from (v_auth.login_locked_until - now())))::int);
    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'retryAfterSeconds', v_retry_secs,
      'remainingAttempts', 0,
      'error', format('Acceso bloqueado temporalmente por seguridad. Intenta nuevamente en %s segundos.', v_retry_secs)
    );
  end if;

  if v_auth.login_locked_until is not null and v_auth.login_locked_until <= now() then
    update public.dsb_auth
    set failed_login_attempts = 0, login_locked_until = null
    where id = v_auth.id;
    v_auth.failed_login_attempts := 0;
  end if;

  v_user_ok := (lower(v_clean_user) = lower(v_auth.username));
  v_pass_ok := public.dsb_verify_secret_hash(p_password, v_auth.password_hash);

  if not v_user_ok or not v_pass_ok then
    v_auth.failed_login_attempts := v_auth.failed_login_attempts + 1;
    if v_auth.failed_login_attempts >= v_max_attempts then
      update public.dsb_auth
      set failed_login_attempts = v_auth.failed_login_attempts,
          login_locked_until = now() + interval '15 minutes'
      where id = v_auth.id;

      return jsonb_build_object(
        'ok', false,
        'locked', true,
        'retryAfterSeconds', 900,
        'remainingAttempts', 0,
        'error', format('Alerta Anti-Hacking: acceso bloqueado por 15 minutos tras %s intentos fallidos.', v_max_attempts)
      );
    end if;

    update public.dsb_auth
    set failed_login_attempts = v_auth.failed_login_attempts
    where id = v_auth.id;

    v_remaining := greatest(0, v_max_attempts - v_auth.failed_login_attempts);
    return jsonb_build_object(
      'ok', false,
      'locked', false,
      'remainingAttempts', v_remaining,
      'error', format('Credenciales incorrectas. Te quedan %s intento(s) antes del bloqueo.', v_remaining)
    );
  end if;

  v_pre_token := encode(gen_random_bytes(24), 'hex');
  update public.dsb_auth
  set failed_login_attempts = 0,
      login_locked_until = null,
      pre_auth_token = v_pre_token,
      pre_auth_expires_at = now() + interval '10 minutes'
  where id = v_auth.id;

  return jsonb_build_object(
    'ok', true,
    'username', v_auth.username,
    'role', coalesce(v_auth.role, 'admin'),
    'preAuthToken', v_pre_token
  );
end;
$$;

create or replace function public.dsb_verify_pin(
  p_pin text,
  p_pre_auth_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_auth public.dsb_auth%rowtype;
  v_max_attempts constant int := 5;
  v_remaining int;
  v_retry_secs int;
  v_session text;
begin
  if p_pre_auth_token is not null and trim(p_pre_auth_token) <> '' then
    select * into v_auth from public.dsb_auth where pre_auth_token = p_pre_auth_token;
  else
    select * into v_auth from public.dsb_auth where id = 'default';
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Módulo de seguridad no inicializado.');
  end if;

  if v_auth.pin_locked_until is not null and v_auth.pin_locked_until > now() then
    v_retry_secs := greatest(1, ceil(extract(epoch from (v_auth.pin_locked_until - now())))::int);
    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'retryAfterSeconds', v_retry_secs,
      'remainingAttempts', 0,
      'error', format('PIN bloqueado temporalmente por seguridad. Espera %s segundos.', v_retry_secs)
    );
  end if;

  if v_auth.pin_locked_until is not null and v_auth.pin_locked_until <= now() then
    update public.dsb_auth
    set failed_pin_attempts = 0, pin_locked_until = null
    where id = v_auth.id;
    v_auth.failed_pin_attempts := 0;
  end if;

  if v_auth.pre_auth_token is null
     or v_auth.pre_auth_expires_at is null
     or v_auth.pre_auth_expires_at <= now()
     or (p_pre_auth_token is not null and v_auth.pre_auth_token <> p_pre_auth_token) then
    return jsonb_build_object(
      'ok', false,
      'expiredFirstFactor', true,
      'error', 'Tu sesión del primer filtro expiró. Ingresa nuevamente tu usuario y contraseña.'
    );
  end if;

  if not public.dsb_verify_secret_hash(trim(coalesce(p_pin, '')), v_auth.pin_hash) then
    v_auth.failed_pin_attempts := v_auth.failed_pin_attempts + 1;
    if v_auth.failed_pin_attempts >= v_max_attempts then
      update public.dsb_auth
      set failed_pin_attempts = v_auth.failed_pin_attempts,
          pin_locked_until = now() + interval '15 minutes'
      where id = v_auth.id;

      return jsonb_build_object(
        'ok', false,
        'locked', true,
        'retryAfterSeconds', 900,
        'remainingAttempts', 0,
        'error', format('Alerta Anti-Hacking: PIN bloqueado por 15 minutos tras %s intentos fallidos.', v_max_attempts)
      );
    end if;

    update public.dsb_auth
    set failed_pin_attempts = v_auth.failed_pin_attempts
    where id = v_auth.id;

    v_remaining := greatest(0, v_max_attempts - v_auth.failed_pin_attempts);
    return jsonb_build_object(
      'ok', false,
      'locked', false,
      'remainingAttempts', v_remaining,
      'error', format('PIN incorrecto. Intentos restantes: %s.', v_remaining)
    );
  end if;

  v_session := encode(gen_random_bytes(32), 'hex');
  update public.dsb_auth
  set failed_pin_attempts = 0,
      pin_locked_until = null,
      pre_auth_token = null,
      pre_auth_expires_at = null,
      session_token = v_session,
      session_expires_at = now() + interval '8 hours'
  where id = v_auth.id;

  return jsonb_build_object(
    'ok', true,
    'sessionToken', v_session,
    'username', v_auth.username,
    'role', coalesce(v_auth.role, 'admin')
  );
end;
$$;

create or replace function public.dsb_verify_session(
  p_session_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_auth public.dsb_auth%rowtype;
begin
  if p_session_token is null or trim(p_session_token) = '' then
    return jsonb_build_object('authenticated', false);
  end if;

  select * into v_auth
  from public.dsb_auth
  where session_token = trim(p_session_token);

  if not found then
    return jsonb_build_object('authenticated', false);
  end if;

  if v_auth.session_token is not null
     and v_auth.session_expires_at is not null
     and v_auth.session_expires_at > now() then
    return jsonb_build_object(
      'authenticated', true,
      'username', v_auth.username,
      'role', coalesce(v_auth.role, 'admin')
    );
  end if;

  return jsonb_build_object('authenticated', false);
end;
$$;

create or replace function public.dsb_update_credentials(
  p_master_password text,
  p_new_username text default null,
  p_new_password text default null,
  p_new_pin text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_auth public.dsb_auth%rowtype;
  v_max_attempts constant int := 5;
  v_remaining int;
  v_retry_secs int;
  v_next_username text;
  v_next_pass_hash text;
  v_next_pin_hash text;
  v_clean_user text := trim(coalesce(p_new_username, ''));
  v_clean_pin text := trim(coalesce(p_new_pin, ''));
begin
  select * into v_auth from public.dsb_auth where id = 'default';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Módulo de seguridad no inicializado.');
  end if;

  if v_auth.master_locked_until is not null and v_auth.master_locked_until > now() then
    v_retry_secs := greatest(1, ceil(extract(epoch from (v_auth.master_locked_until - now())))::int);
    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'retryAfterSeconds', v_retry_secs,
      'error', format('Cambio de credenciales bloqueado temporalmente (%ss).', v_retry_secs)
    );
  end if;

  if v_auth.master_locked_until is not null and v_auth.master_locked_until <= now() then
    update public.dsb_auth
    set failed_master_attempts = 0, master_locked_until = null
    where id = 'default';
    v_auth.failed_master_attempts := 0;
  end if;

  if coalesce(v_auth.master_hash, '') = ''
     or not public.dsb_verify_secret_hash(coalesce(p_master_password, ''), v_auth.master_hash) then
    v_auth.failed_master_attempts := v_auth.failed_master_attempts + 1;
    if v_auth.failed_master_attempts >= v_max_attempts then
      update public.dsb_auth
      set failed_master_attempts = v_auth.failed_master_attempts,
          master_locked_until = now() + interval '15 minutes'
      where id = 'default';

      return jsonb_build_object(
        'ok', false,
        'locked', true,
        'retryAfterSeconds', 900,
        'remainingAttempts', 0,
        'error', 'Llave maestra inválida. Bloqueo preventivo activado por 15 minutos.'
      );
    end if;

    update public.dsb_auth
    set failed_master_attempts = v_auth.failed_master_attempts
    where id = 'default';

    v_remaining := greatest(0, v_max_attempts - v_auth.failed_master_attempts);
    return jsonb_build_object(
      'ok', false,
      'locked', false,
      'remainingAttempts', v_remaining,
      'error', format('Llave de autorización maestra inválida. Intentos restantes: %s.', v_remaining)
    );
  end if;

  v_next_username := v_auth.username;
  v_next_pass_hash := v_auth.password_hash;
  v_next_pin_hash := v_auth.pin_hash;

  if length(v_clean_user) > 0 then
    if length(v_clean_user) < 3 then
      return jsonb_build_object('ok', false, 'error', 'El usuario debe tener al menos 3 caracteres.');
    end if;
    v_next_username := v_clean_user;
  end if;

  if p_new_password is not null and length(p_new_password) > 0 then
    if length(p_new_password) < 6 then
      return jsonb_build_object('ok', false, 'error', 'La nueva contraseña debe tener al menos 6 caracteres.');
    end if;
    v_next_pass_hash := crypt(p_new_password, gen_salt('bf', 10));
  end if;

  if length(v_clean_pin) > 0 then
    if v_clean_pin !~ '^\d{4,12}$' then
      return jsonb_build_object('ok', false, 'error', 'El nuevo PIN debe contener entre 4 y 12 dígitos numéricos.');
    end if;
    v_next_pin_hash := crypt(v_clean_pin, gen_salt('bf', 10));
  end if;

  update public.dsb_auth
  set username = v_next_username,
      password_hash = v_next_pass_hash,
      pin_hash = v_next_pin_hash,
      token_version = coalesce(token_version, 1) + 1,
      failed_master_attempts = 0,
      master_locked_until = null,
      updated_at = now()
  where id = 'default';

  return jsonb_build_object(
    'ok', true,
    'username', v_next_username,
    'message', 'Credenciales de seguridad actualizadas correctamente.'
  );
end;
$$;

revoke execute on function public.dsb_login_step1(text, text) from anon, authenticated, public;
revoke execute on function public.dsb_verify_pin(text, text) from anon, authenticated, public;
revoke execute on function public.dsb_verify_session(text) from anon, authenticated, public;
revoke execute on function public.dsb_update_credentials(text, text, text, text) from anon, authenticated, public;

grant execute on function public.dsb_login_step1(text, text) to service_role;
grant execute on function public.dsb_verify_pin(text, text) to service_role;
grant execute on function public.dsb_verify_session(text) to service_role;
grant execute on function public.dsb_update_credentials(text, text, text, text) to service_role;

-- ----------------------------------------------------------------------------
-- 7. Datos semilla iniciales (idempotentes)
-- ----------------------------------------------------------------------------
insert into public.app_settings (
  id,
  advisor_name,
  host_title,
  brand_subtitle,
  default_ticket_amount,
  require_pin,
  pin_code,
  gift_theme,
  custom_box_color,
  showcase_style,
  randomize_gifts,
  referral_prize_rule,
  process_controls
)
values (
  'default',
  'Jose Miguel Ciprian',
  'The Ciprian Company',
  'The Ciprian Company · Show de Cocina',
  2792,
  false,
  '',
  'autumn',
  '#C88A2B',
  'luminous-gold',
  true,
  '{"prizeName":"Premio Embajador Royal Prestige","metric":"leads","targetCount":5,"maxWinners":3,"pointsPerLead":1,"pointsPerCita":3,"pointsPerDemo":5,"pointsPerOrden":10}'::jsonb,
  '{"publicFormEnabled":true,"publicFormDisabledTitle":"Experiencia en Pausa Temporal","publicFormDisabledMessage":"Estamos preparando una nueva edición del Show de Cocina Royal Prestige. Vuelve muy pronto.","welcomeVideoEnabled":true,"qualificationQuizEnabled":true,"giftRevealEnabled":true,"clientGuardEnabled":true,"authorizedLeaderCreatorIds":[]}'::jsonb
)
on conflict (id) do nothing;

delete from public.gifts
where id in ('gift-cutlery', 'gift-bowls', 'gift-sandokan', 'gift-warner', 'gift-bamboo');

insert into public.gifts (
  id,
  name,
  subtitle,
  usage_tip,
  tag,
  visual_key,
  custom_image_url,
  accent_color,
  active,
  stock_label,
  probability,
  sort_order
)
values
  (
    'gift-utensils-6',
    'Juego de Utensilios de 6 Piezas',
    'Set de 6 utensilios profesionales Royal Prestige en acero inoxidable de grado quirúrgico.',
    'Úsalos para voltear, servir pastas, guisos y caldos sin rayar ni dañar tus ollas o sartenes.',
    'Colección Acero · $300 USD',
    'cutlery',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.48_ccc0c9bc-Photoroom.png',
    '#C88A2B',
    true,
    'Edición Exclusiva',
    30,
    1
  ),
  (
    'gift-utensil-holder',
    'Recipiente para Utensilios',
    'Cilindro organizador Royal Prestige en acero inoxidable cepillado con base firme (MISC SP0145).',
    'Mantén tus espátulas y cucharones favoritos secos, ordenados y siempre a la mano junto a la estufa.',
    'Organización · $99 USD',
    'pot',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.48_b86f199c-Photoroom.png',
    '#8C6E58',
    true,
    'Disponible',
    30,
    2
  ),
  (
    'gift-bowls-3',
    'Juego de 3 Tazones para Mezclar',
    'Set de 3 tazones herméticos en acero inoxidable con base antideslizante y tapas selladoras (PREM PR4902).',
    'Prepara masas, marina carnes y conserva ensaladas frescas por más días gracias a su sello hermético.',
    'Favorito del Chef · $500 USD',
    'bowls',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.48_17872483-Photoroom.png',
    '#B84A27',
    true,
    'Alta Demanda',
    30,
    3
  ),
  (
    'gift-santoku-5',
    'Cuchillo Santoku 5"',
    'Cuchillo de precisión alveolado de 5 pulgadas con acero forjado Royal Prestige (MISC SP0296).',
    'Sus alvéolos evitan que el alimento se pegue al rebanar verduras finas, quesos o filetes con corte limpio.',
    'Corte Maestro · $550 USD',
    'knife',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.49_a69260c7-Photoroom.png',
    '#8C3B20',
    true,
    'Edición Limitada',
    5,
    4
  ),
  (
    'gift-cleaver-7',
    'Hacha de Cocina de 7"',
    'Hacha profesional de 7 pulgadas en acero balanceado de alto desempeño Royal Prestige (MRCH CU0825).',
    'Aprovecha su hoja ancha para trozar carnes con firmeza y trasladar ingredientes picados de la tabla a la olla.',
    'Precision Cut · $450 USD',
    'knife',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.49_4eb72c8b-Photoroom.png',
    '#5B4636',
    true,
    'Disponible',
    3,
    5
  ),
  (
    'gift-icecream-2',
    'Juego de 2 Copas para Helado',
    'Dúo de copas térmicas de acero pulido espejo diseñadas para postres y sorbetes (MISC SP0252).',
    'Enfría las copas 5 minutos antes de servir para mantener helados, mousses o frutas fríos por más tiempo.',
    'Mesa Gourmet · $199 USD',
    'bowls',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.49_0f9b4d38-Photoroom.png',
    '#C88A2B',
    true,
    'Disponible',
    30,
    6
  ),
  (
    'gift-mugs-2',
    'Juego de 2 Tazas con Pared Doble',
    'Par de tazas térmicas de doble pared en acero inoxidable Royal Prestige (MISC SP0136).',
    'Disfruta café, té o chocolate a temperatura ideal sin quemarte las manos ni generar condensación.',
    'Experiencia Térmica · $200 USD',
    'kettle',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.50_c2f45d1c-Photoroom.png',
    '#7C4327',
    true,
    'Disponible',
    30,
    7
  ),
  (
    'gift-bamboo-large',
    'Tabla de Bambú Grande',
    'Tabla de corte artesanal en bambú orgánico prensado con canal colector de jugos (PREM PR0008).',
    'Corta con seguridad cuidando el filo de tus cuchillos y usa su canal lateral para recoger jugos al asar carnes.',
    'Madera Noble · $300 USD',
    'bamboo',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.50_ba6c52cc-Photoroom.png',
    '#A66328',
    true,
    'Disponible',
    5,
    8
  ),
  (
    'gift-warmer-pro',
    'Royal Prestige Warmer Pro',
    'Contenedor térmico eléctrico portátil para conservar tortillas y platillos calientes (PREM PE4000).',
    'Mantén tus tortillas suaves y comidas calientes en la mesa o en reuniones gracias a su batería recargable portátil.',
    'Edición Estrella · $600 USD',
    'thermo',
    '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.50_621e0247-Photoroom.png',
    '#4B644A',
    true,
    'Edición Estrella',
    10,
    9
  )
on conflict (id) do nothing;

-- Idempotente y sin pérdida de datos: respeta cualquier contraseña/PIN/usuario personalizado existente
-- (incluyendo AdminCiprian, KevinyKaren, Vendedores y Telemarketing) y evita colisiones por índices únicos.
insert into public.dsb_auth (
  id,
  username,
  display_name,
  role,
  tag,
  active,
  password_hash,
  pin_hash,
  master_hash,
  token_version
)
values (
  'default',
  'AdminCiprian',
  'Administrador Ciprian',
  'lider',
  'ADMIN-CIPRIAN',
  true,
  '$2a$10$4uVKRgYY9yuM1KgBWCsAEuADvJEoaLNZwbjb0vCOih5MqnTCEdh.G',
  '$2a$10$Ht.aqXlB7b3GzsEpA5x6zuv7c/QE8vF1rDd2cn48lZeEk/os2bZ3y',
  '$2a$10$p0RyMN7tmRgzKJoZRKjAY./8t6TFXwXcZ2riAbOAR0DbgPTH4IgX2',
  1
),
(
  'telemarketing',
  'Telemarketing',
  'Telemarketing',
  'telemarketing',
  'TELEMARKETING',
  true,
  'sha256$caller_pwd_s1$619d4db488230618b7cae0edb9032dbaa4e5817d3b1cc1cf079a76f07c5f3295',
  null,
  '$2a$10$p0RyMN7tmRgzKJoZRKjAY./8t6TFXwXcZ2riAbOAR0DbgPTH4IgX2',
  1
),
(
  'ai-manager-juan',
  'JuanOrozco',
  'Juan Orozco',
  'ai_manager',
  'AI-MANAGER',
  true,
  'sha256$aimgr_juan_s1$aaf24671f119321b092e5e2e2b17a86e4c79e7d6bc3f0dbc4742cdbc36b9b38e',
  null,
  '',
  1
)
on conflict do nothing;
