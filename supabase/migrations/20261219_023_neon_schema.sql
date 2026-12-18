-- Studier schema for Neon (Postgres 17, Neon Auth + Data API).
-- Applied to Neon project "studier" (Sydney) on 2026-12-19. This is the whole
-- schema in one file, not a step on top of migration 022: Neon started empty.
-- Ported from Supabase project nyljkalkojpexliomzzf on 2026-12-19.
-- Differences from Supabase:
--   * users live in neon_auth."user" (uuid ids); foreign keys point there.
--   * the signed-out role is "anonymous" (Supabase: anon).
--   * handle_new_user (a trigger on auth.users) cannot exist on Neon's managed
--     user table, so profile creation and the invite code are handled by
--     public.complete_signup, which the app calls once the new account is signed in.
--   * delete_my_account removes the app data; the app then deletes the sign-in
--     account through Neon Auth, because the database cannot delete from neon_auth.

create extension if not exists pgcrypto;
create schema if not exists private;

create table public.invite_codes (
  code text primary key,
  role text not null default 'user' check (role in ('user', 'admin')),
  is_active boolean not null default true,
  max_uses integer not null default 10 check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create table public.profiles (
  id uuid primary key references neon_auth."user"(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz default now(),
  display_name text,
  consent_accepted_at timestamptz,
  consent_version text,
  privacy_version text,
  privacy_accepted_at timestamptz,
  invite_code_used text
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references neon_auth."user"(id) on delete cascade,
  category text not null default 'other',
  message text not null,
  created_at timestamptz not null default now(),
  constraint feedback_category_allowed check (category in ('bug', 'idea', 'other')),
  constraint feedback_message_length check (length(trim(message)) between 1 and 2000)
);
create index feedback_owner on public.feedback (owner_id);
create index feedback_created on public.feedback (created_at desc);

create table public.studies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references neon_auth."user"(id) on delete cascade,
  slug text not null unique,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  welcome_text jsonb not null default '[]'::jsonb,
  welcome_bullets jsonb not null default '[]'::jsonb,
  privacy_text jsonb not null default '[]'::jsonb,
  end_text jsonb not null default '[]'::jsonb,
  data_collection_settings jsonb not null default '{"record_depth": true, "record_match_type": true, "record_click_count": true, "record_first_click": true, "record_time_seconds": true, "record_click_history": true, "record_backtrack_count": true, "record_hesitation_flag": true}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  published_at timestamptz,
  closed_at timestamptz,
  expires_at timestamptz,
  study_type text not null default 'tree_test' check (study_type in ('tree_test', 'tone_test'))
);
create index studies_expires_at_idx on public.studies (expires_at);
create index studies_study_type_idx on public.studies (study_type);
create index studies_owner_id_idx on public.studies (owner_id);

create table public.study_trees (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  csv_text text not null default '',
  tree_json jsonb not null default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index study_trees_study_id_idx on public.study_trees (study_id);

create table public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  task_order integer not null,
  task_text text not null,
  target_paths jsonb not null default '[]'::jsonb,
  acceptable_paths jsonb not null default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index study_tasks_study_id_idx on public.study_tasks (study_id);

create table public.study_final_questions (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  question_order integer not null,
  question_key text not null,
  question_type text not null check (question_type in ('choice', 'text')),
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  question_position text not null default 'final' check (question_position in ('pre', 'final'))
);
create index study_final_questions_position_order_idx on public.study_final_questions (study_id, question_position, question_order);

create table public.participant_sessions (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  participant_id text not null,
  started_at timestamptz default now(),
  completed_at timestamptz,
  unique (study_id, participant_id)
);

create table public.task_responses (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  participant_id text not null,
  task_id uuid not null references public.study_tasks(id) on delete cascade,
  task_order integer not null,
  task_text text not null,
  selected_path text,
  skipped boolean default false,
  target_path text,
  target_paths jsonb,
  acceptable_paths jsonb,
  match_type text,
  is_correct boolean,
  first_click_path text,
  click_history jsonb,
  depth integer,
  click_count integer,
  backtrack_count integer,
  hesitation_flag boolean,
  time_seconds integer,
  submitted_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (study_id, participant_id, task_id)
);
create index task_responses_task_id_idx on public.task_responses (task_id);

create table public.final_responses (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  participant_id text not null,
  final_answers jsonb not null default '{}'::jsonb,
  submitted_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (study_id, participant_id)
);

create table public.tone_test_settings (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null unique references public.studies(id) on delete cascade,
  scenario text not null default '',
  content_goal text not null default '',
  sensitivity_level text,
  variant_mode text not null default 'single_random' check (variant_mode in ('single_random', 'compare_all')),
  content_score_weights_json jsonb not null default '{"content_quality": 25, "agency_assurance": 35, "audience_evidence": 40}'::jsonb,
  active_roles_json jsonb not null default '{"agency": true, "editor": true, "audience": true}'::jsonb,
  evidence_confidence_settings_json jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  blame_flag_threshold numeric(3,2) not null default 3.5,
  constraint tone_test_settings_blame_threshold_range check (blame_flag_threshold >= 1 and blame_flag_threshold <= 5)
);
create index tone_test_settings_study_id_idx on public.tone_test_settings (study_id);

create table public.tone_variants (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  label text not null default '',
  variant_text text not null default '',
  internal_note text,
  display_order integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index tone_variants_study_id_idx on public.tone_variants (study_id);
create index tone_variants_study_order_idx on public.tone_variants (study_id, display_order);

create table public.tone_questions (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  role_key text not null check (role_key in ('audience', 'agency', 'editor')),
  question_type text not null check (question_type in ('rating', 'open', 'gate')),
  question_text text not null default '',
  gate_key text check (gate_key is null or gate_key in ('policy_accuracy', 'safety_risk', 'privacy_consent', 'harm_blame_stigma', 'operational_promise', 'accessibility_readability')),
  gate_critical boolean not null default false,
  required boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint tone_questions_study_id_role_key_question_type_display_orde_key unique (study_id, role_key, question_type, display_order),
  constraint tone_questions_critical_only_on_gates check (gate_critical = false or question_type = 'gate'),
  constraint tone_questions_gate_key_matches_type check ((question_type = 'gate' and gate_key is not null) or (question_type <> 'gate' and gate_key is null))
);
create index tone_questions_study_id_idx on public.tone_questions (study_id);
create index tone_questions_study_role_idx on public.tone_questions (study_id, role_key, display_order);

create table public.tone_sessions (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  participant_id text not null,
  selected_role text not null check (selected_role in ('audience', 'agency', 'editor')),
  assigned_variant_id uuid references public.tone_variants(id) on delete set null,
  variant_order_json jsonb,
  preferred_variant_id uuid references public.tone_variants(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (study_id, participant_id)
);
create index tone_sessions_study_idx on public.tone_sessions (study_id);
create index tone_sessions_assigned_variant_id_idx on public.tone_sessions (assigned_variant_id);
create index tone_sessions_preferred_variant_id_idx on public.tone_sessions (preferred_variant_id);

create table public.tone_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.tone_sessions(id) on delete cascade,
  study_id uuid not null references public.studies(id) on delete cascade,
  question_id uuid not null references public.tone_questions(id) on delete cascade,
  variant_id uuid references public.tone_variants(id) on delete cascade,
  rating_value smallint check (rating_value >= 1 and rating_value <= 5),
  text_value text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  not_applicable boolean not null default false,
  constraint tone_responses_has_a_value check (not_applicable or rating_value is not null or nullif(trim(coalesce(text_value, '')), '') is not null),
  constraint tone_responses_na_is_empty check ((not not_applicable) or (rating_value is null and nullif(trim(coalesce(text_value, '')), '') is null))
);
create unique index tone_responses_unique_answer on public.tone_responses (session_id, question_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index tone_responses_study_idx on public.tone_responses (study_id);
create index tone_responses_session_idx on public.tone_responses (session_id);
create index tone_responses_question_id_idx on public.tone_responses (question_id);
create index tone_responses_variant_id_idx on public.tone_responses (variant_id);

create table public.tone_gate_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.tone_sessions(id) on delete cascade,
  study_id uuid not null references public.studies(id) on delete cascade,
  question_id uuid not null references public.tone_questions(id) on delete cascade,
  gate_key text not null check (gate_key in ('policy_accuracy', 'safety_risk', 'privacy_consent', 'harm_blame_stigma', 'operational_promise', 'accessibility_readability')),
  variant_id uuid references public.tone_variants(id) on delete cascade,
  gate_status text not null check (gate_status in ('pass', 'concern', 'fail')),
  comment text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index tone_gate_responses_unique_answer on public.tone_gate_responses (session_id, question_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index tone_gate_responses_study_idx on public.tone_gate_responses (study_id);
create index tone_gate_responses_session_idx on public.tone_gate_responses (session_id);
create index tone_gate_responses_question_id_idx on public.tone_gate_responses (question_id);
create index tone_gate_responses_variant_id_idx on public.tone_gate_responses (variant_id);

-- Helper functions used by the policies.
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
create or replace function private.is_study_owner(study_uuid uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.studies where id = study_uuid and owner_id = auth.uid());
$$;
create or replace function private.is_study_published(study_uuid uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.studies where id = study_uuid and status = 'published');
$$;

-- Row level security, same rules as Supabase.
alter table public.invite_codes enable row level security;
alter table public.profiles enable row level security;
alter table public.feedback enable row level security;
alter table public.studies enable row level security;
alter table public.study_trees enable row level security;
alter table public.study_tasks enable row level security;
alter table public.study_final_questions enable row level security;
alter table public.participant_sessions enable row level security;
alter table public.task_responses enable row level security;
alter table public.final_responses enable row level security;
alter table public.tone_test_settings enable row level security;
alter table public.tone_variants enable row level security;
alter table public.tone_questions enable row level security;
alter table public.tone_sessions enable row level security;
alter table public.tone_responses enable row level security;
alter table public.tone_gate_responses enable row level security;

create policy feedback_insert_own on public.feedback for insert to authenticated with check (owner_id = (select auth.uid()));
create policy feedback_select_own on public.feedback for select to authenticated using (owner_id = (select auth.uid()));

create policy "profiles admin update" on public.profiles for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "profiles own display name update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles own or admin select" on public.profiles for select to authenticated using (id = (select auth.uid()) or private.is_admin());

create policy "studies owner insert" on public.studies for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "studies owner or admin delete" on public.studies for delete to authenticated using (owner_id = (select auth.uid()));
create policy "studies owner or admin select" on public.studies for select to authenticated using (owner_id = (select auth.uid()));
create policy "studies owner or admin update" on public.studies for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "final questions owner admin all" on public.study_final_questions for all to authenticated using (private.is_study_owner(study_id)) with check (private.is_study_owner(study_id));
create policy "final questions owner admin or published select" on public.study_final_questions for select to anonymous, authenticated using (private.is_study_published(study_id) or private.is_study_owner(study_id));
create policy "tasks owner admin all" on public.study_tasks for all to authenticated using (private.is_study_owner(study_id)) with check (private.is_study_owner(study_id));
create policy "tasks owner admin or published select" on public.study_tasks for select to anonymous, authenticated using (private.is_study_published(study_id) or private.is_study_owner(study_id));
create policy "trees owner admin all" on public.study_trees for all to authenticated using (private.is_study_owner(study_id)) with check (private.is_study_owner(study_id));
create policy "trees owner admin or published select" on public.study_trees for select to anonymous, authenticated using (private.is_study_published(study_id) or private.is_study_owner(study_id));
create policy "tone questions owner admin all" on public.tone_questions for all to authenticated using (private.is_study_owner(study_id)) with check (private.is_study_owner(study_id));
create policy "tone questions owner admin or published select" on public.tone_questions for select to anonymous, authenticated using (private.is_study_published(study_id) or private.is_study_owner(study_id));
create policy "tone settings owner admin all" on public.tone_test_settings for all to authenticated using (private.is_study_owner(study_id)) with check (private.is_study_owner(study_id));
create policy "tone settings owner admin or published select" on public.tone_test_settings for select to anonymous, authenticated using (private.is_study_published(study_id) or private.is_study_owner(study_id));
create policy "tone variants owner admin all" on public.tone_variants for all to authenticated using (private.is_study_owner(study_id)) with check (private.is_study_owner(study_id));
create policy "tone variants owner admin or published select" on public.tone_variants for select to anonymous, authenticated using (private.is_study_published(study_id) or private.is_study_owner(study_id));

create policy "final responses owner admin select" on public.final_responses for select to authenticated using (private.is_study_owner(study_id));
create policy "Owners and admins can delete final responses" on public.final_responses for delete to authenticated using (exists (select 1 from public.studies join public.profiles on profiles.id = (select auth.uid()) where studies.id = final_responses.study_id and (studies.owner_id = (select auth.uid()) or profiles.role = 'admin')));
create policy "sessions owner admin select" on public.participant_sessions for select to authenticated using (private.is_study_owner(study_id));
create policy "Owners and admins can delete participant sessions" on public.participant_sessions for delete to authenticated using (exists (select 1 from public.studies join public.profiles on profiles.id = (select auth.uid()) where studies.id = participant_sessions.study_id and (studies.owner_id = (select auth.uid()) or profiles.role = 'admin')));
create policy "task responses owner admin select" on public.task_responses for select to authenticated using (private.is_study_owner(study_id));
create policy "Owners and admins can delete task responses" on public.task_responses for delete to authenticated using (exists (select 1 from public.studies join public.profiles on profiles.id = (select auth.uid()) where studies.id = task_responses.study_id and (studies.owner_id = (select auth.uid()) or profiles.role = 'admin')));
create policy "tone gate responses owner admin delete" on public.tone_gate_responses for delete to authenticated using (private.is_study_owner(study_id));
create policy "tone gate responses owner admin select" on public.tone_gate_responses for select to authenticated using (private.is_study_owner(study_id));
create policy "tone responses owner admin delete" on public.tone_responses for delete to authenticated using (private.is_study_owner(study_id));
create policy "tone responses owner admin select" on public.tone_responses for select to authenticated using (private.is_study_owner(study_id));
create policy "tone sessions owner admin delete" on public.tone_sessions for delete to authenticated using (private.is_study_owner(study_id));
create policy "tone sessions owner admin select" on public.tone_sessions for select to authenticated using (private.is_study_owner(study_id));

-- Functions the app calls.
create or replace function public.validate_invite_code(p_code text) returns boolean language plpgsql security definer set search_path to '' as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_invite public.invite_codes%rowtype;
begin
  if v_code = '' then return false; end if;
  select * into v_invite from public.invite_codes where code = v_code;
  if not found then return false; end if;
  if v_invite.is_active is not true then return false; end if;
  if v_invite.expires_at is not null and v_invite.expires_at < now() then return false; end if;
  if v_invite.used_count >= v_invite.max_uses then return false; end if;
  return true;
end; $$;

-- Replaces the Supabase handle_new_user trigger. Called by the app once the new
-- account is signed in. Uses up the invite code, takes the role from it and
-- creates the profile. Safe to call again: it does nothing once the profile exists.
create or replace function public.complete_signup(p_invite_code text default null, p_display_name text default null, p_consent_version text default null, p_privacy_version text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text := nullif(upper(trim(coalesce(p_invite_code, ''))), '');
  v_role text;
  v_consent text := nullif(trim(coalesce(p_consent_version, '')), '');
  v_privacy text := nullif(trim(coalesce(p_privacy_version, '')), '');
  v_email text;
begin
  if v_uid is null then raise exception 'Not signed in.'; end if;
  if exists (select 1 from public.profiles where id = v_uid) then return; end if;
  if v_code is null then raise exception 'An invite code is required.'; end if;

  update public.invite_codes
     set used_count = used_count + 1
   where code = v_code and is_active
     and (expires_at is null or expires_at > now())
     and (max_uses is null or used_count < max_uses)
  returning role into v_role;
  if not found then raise exception 'Invite code is not valid or has reached its limit.'; end if;

  select lower(u.email) into v_email from neon_auth."user" u where u.id = v_uid;

  insert into public.profiles (id, email, role, display_name, consent_version, consent_accepted_at, privacy_version, privacy_accepted_at, invite_code_used)
  values (v_uid, v_email, coalesce(v_role, 'user'),
          nullif(trim(coalesce(p_display_name, '')), ''),
          v_consent, case when v_consent is not null then now() end,
          v_privacy, case when v_privacy is not null then now() end,
          v_code)
  on conflict (id) do nothing;
end; $$;

create or replace function public.accept_platform_consent(p_consent_version text) returns boolean language plpgsql security definer set search_path to '' as $$
declare v_consent_version text := nullif(trim(coalesce(p_consent_version, '')), '');
begin
  if auth.uid() is null then raise exception 'Not signed in.'; end if;
  if v_consent_version is null then raise exception 'Consent version is required.'; end if;
  update public.profiles set consent_accepted_at = now(), consent_version = v_consent_version where id = auth.uid();
  return true;
end; $$;

-- Removes the caller's app data. The app then deletes the sign-in account
-- through Neon Auth. The last administrator cannot delete themselves.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path to '' as $$
declare
  caller uuid := auth.uid();
  caller_role text;
  other_admins integer;
begin
  if caller is null then raise exception 'Not signed in.'; end if;
  select role into caller_role from public.profiles where id = caller;
  if caller_role = 'admin' then
    select count(*) into other_admins from public.profiles where role = 'admin' and id <> caller;
    if other_admins = 0 then
      raise exception 'This is the only administrator account. Make another account an administrator before deleting this one.';
    end if;
  end if;
  delete from public.studies where owner_id = caller;
  delete from public.feedback where owner_id = caller;
  delete from public.profiles where id = caller;
end; $$;

create or replace function public.admin_feedback_list()
returns table(id uuid, user_id uuid, email text, display_name text, category text, message text, created_at timestamptz)
language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'Not authorised'; end if;
  return query
  select f.id, f.owner_id, u.email::text, p.display_name, f.category, f.message, f.created_at
  from public.feedback f
  join neon_auth."user" u on u.id = f.owner_id
  left join public.profiles p on p.id = f.owner_id
  order by f.created_at desc;
end; $$;

create or replace function public.admin_study_overview()
returns table(reference text, owner_name text, owner_email text, study_type text, status text, created_at timestamptz, published_at timestamptz, closed_at timestamptz, expires_at timestamptz, participants bigint, completed bigint)
language sql stable security definer set search_path to '' as $$
  select upper(left(s.id::text, 6)), coalesce(p.display_name, ''), coalesce(u.email::text, ''),
    s.study_type, s.status, s.created_at, s.published_at, s.closed_at, s.expires_at,
    case s.study_type when 'tone_test' then (select count(*) from public.tone_sessions t where t.study_id = s.id)
      else (select count(*) from public.participant_sessions ps where ps.study_id = s.id) end,
    case s.study_type when 'tone_test' then (select count(*) from public.tone_sessions t where t.study_id = s.id and t.completed_at is not null)
      else (select count(*) from public.participant_sessions ps where ps.study_id = s.id and ps.completed_at is not null) end
  from public.studies s
  left join public.profiles p on p.id = s.owner_id
  left join neon_auth."user" u on u.id = s.owner_id
  where private.is_admin() and s.owner_id <> auth.uid()
  order by s.created_at desc;
$$;

create or replace function public.get_public_study(p_slug text) returns jsonb language sql stable security definer set search_path to '' as $$
  select to_jsonb(s) from (
    select id, slug, title, status, study_type, welcome_text, welcome_bullets, privacy_text, end_text,
           data_collection_settings, expires_at, closed_at
    from public.studies
    where slug = p_slug and (status = 'published' or owner_id = auth.uid() or private.is_admin())
  ) s;
$$;

-- Participant functions: unchanged from Supabase. They only touch public and private.
create or replace function public.get_tone_session(p_study_id uuid, p_participant_id text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare
  v_participant_id text := nullif(trim(coalesce(p_participant_id, '')), '');
  v_session public.tone_sessions%rowtype;
begin
  if p_study_id is null or v_participant_id is null then return null; end if;
  if not private.is_study_published(p_study_id) then return null; end if;
  select * into v_session from public.tone_sessions where study_id = p_study_id and participant_id = v_participant_id;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v_session.id,
    'selected_role', v_session.selected_role,
    'assigned_variant_id', v_session.assigned_variant_id,
    'variant_order_json', v_session.variant_order_json,
    'preferred_variant_id', v_session.preferred_variant_id,
    'started_at', v_session.started_at,
    'completed_at', v_session.completed_at,
    'answer_count', (select count(*) from public.tone_responses where session_id = v_session.id)
                  + (select count(*) from public.tone_gate_responses where session_id = v_session.id)
  );
end; $$;

create or replace function public.tone_session_id_for_writing(p_study_id uuid, p_participant_id text) returns uuid language plpgsql security definer set search_path to '' as $$
declare
  v_participant_id text := nullif(trim(coalesce(p_participant_id, '')), '');
  v_session public.tone_sessions%rowtype;
begin
  if p_study_id is null or v_participant_id is null then raise exception 'study_id and participant_id are required.'; end if;
  if not private.is_study_published(p_study_id) then raise exception 'This test is not accepting responses.'; end if;
  select * into v_session from public.tone_sessions where study_id = p_study_id and participant_id = v_participant_id;
  if not found then raise exception 'Choose a role before answering.'; end if;
  if v_session.completed_at is not null then raise exception 'This response has already been submitted.'; end if;
  return v_session.id;
end; $$;

create or replace function public.start_tone_session(p_study_id uuid, p_participant_id text, p_role text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_participant_id text := nullif(trim(coalesce(p_participant_id, '')), '');
  v_role text := nullif(trim(lower(coalesce(p_role, ''))), '');
  v_settings public.tone_test_settings%rowtype;
  v_active jsonb;
  v_existing public.tone_sessions%rowtype;
  v_answers int;
  v_assigned uuid;
  v_order jsonb;
begin
  if p_study_id is null or v_participant_id is null or v_role is null then raise exception 'study_id, participant_id and role are required.'; end if;
  if v_role not in ('audience', 'agency', 'editor') then raise exception 'Unknown role.'; end if;
  if not private.is_study_published(p_study_id) then raise exception 'This test is not accepting responses.'; end if;
  select * into v_settings from public.tone_test_settings where study_id = p_study_id;
  if not found then raise exception 'This test is not set up yet.'; end if;
  v_active := coalesce(v_settings.active_roles_json, '{}'::jsonb);
  if coalesce((v_active->>v_role)::boolean, true) is not true then raise exception 'That role is not active for this test.'; end if;
  select * into v_existing from public.tone_sessions where study_id = p_study_id and participant_id = v_participant_id;
  if found then
    select count(*) into v_answers from public.tone_responses where session_id = v_existing.id;
    if v_answers = 0 then
      select count(*) into v_answers from public.tone_gate_responses where session_id = v_existing.id;
    end if;
    if v_answers = 0 and v_existing.selected_role is distinct from v_role then
      update public.tone_sessions set selected_role = v_role where id = v_existing.id;
    end if;
    return public.get_tone_session(p_study_id, v_participant_id);
  end if;
  if coalesce(v_settings.variant_mode, 'single_random') = 'compare_all' then
    select jsonb_agg(id order by ord) into v_order
    from (select id, random() as ord from public.tone_variants where study_id = p_study_id) shuffled;
  else
    select id into v_assigned from public.tone_variants where study_id = p_study_id order by random() limit 1;
  end if;
  insert into public.tone_sessions (study_id, participant_id, selected_role, assigned_variant_id, variant_order_json)
  values (p_study_id, v_participant_id, v_role, v_assigned, v_order)
  on conflict (study_id, participant_id) do nothing;
  return public.get_tone_session(p_study_id, v_participant_id);
end; $$;

create or replace function public.complete_tone_session(p_study_id uuid, p_participant_id text, p_preferred_variant_id uuid default null) returns void language plpgsql security definer set search_path to '' as $$
declare v_session_id uuid;
begin
  v_session_id := public.tone_session_id_for_writing(p_study_id, p_participant_id);
  update public.tone_sessions
     set completed_at = now(), preferred_variant_id = coalesce(p_preferred_variant_id, preferred_variant_id)
   where id = v_session_id;
end; $$;

create or replace function public.submit_tone_gate_response(p_study_id uuid, p_participant_id text, p_question_id uuid, p_gate_status text, p_variant_id uuid default null, p_comment text default null) returns void language plpgsql security definer set search_path to '' as $$
declare
  v_session_id uuid;
  v_question public.tone_questions%rowtype;
  v_status text := nullif(trim(lower(coalesce(p_gate_status, ''))), '');
begin
  v_session_id := public.tone_session_id_for_writing(p_study_id, p_participant_id);
  if v_status not in ('pass', 'concern', 'fail') then raise exception 'Gate status must be pass, concern or fail.'; end if;
  select * into v_question from public.tone_questions where id = p_question_id and study_id = p_study_id and question_type = 'gate';
  if not found then raise exception 'Unknown risk gate question for this test.'; end if;
  insert into public.tone_gate_responses (session_id, study_id, question_id, gate_key, variant_id, gate_status, comment)
  values (v_session_id, p_study_id, p_question_id, v_question.gate_key, p_variant_id, v_status, nullif(trim(coalesce(p_comment, '')), ''))
  on conflict (session_id, question_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid))
  do update set gate_status = excluded.gate_status, comment = excluded.comment, updated_at = now();
end; $$;

create or replace function public.submit_tone_response(p_study_id uuid, p_participant_id text, p_question_id uuid, p_variant_id uuid default null, p_rating_value smallint default null, p_text_value text default null, p_not_applicable boolean default false) returns void language plpgsql security definer set search_path to '' as $$
declare
  v_session_id uuid;
  v_question public.tone_questions%rowtype;
  v_text text;
  v_rating smallint;
begin
  v_session_id := public.tone_session_id_for_writing(p_study_id, p_participant_id);
  select * into v_question from public.tone_questions where id = p_question_id and study_id = p_study_id;
  if not found then raise exception 'Unknown question for this test.'; end if;
  if v_question.question_type = 'gate' then raise exception 'Use submit_tone_gate_response for a risk gate question.'; end if;
  if p_not_applicable and v_question.question_type <> 'rating' then raise exception 'Only a rating question can be marked not applicable.'; end if;
  if p_not_applicable then
    v_rating := null; v_text := null;
  else
    v_rating := p_rating_value; v_text := nullif(trim(coalesce(p_text_value, '')), '');
  end if;
  insert into public.tone_responses (session_id, study_id, question_id, variant_id, rating_value, text_value, not_applicable)
  values (v_session_id, p_study_id, p_question_id, p_variant_id, v_rating, v_text, coalesce(p_not_applicable, false))
  on conflict (session_id, question_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid))
  do update set rating_value = excluded.rating_value, text_value = excluded.text_value, not_applicable = excluded.not_applicable, updated_at = now();
end; $$;

create or replace function public.submit_task_response(p_response jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare
  v_study_id uuid := nullif(p_response->>'study_id', '')::uuid;
  v_participant_id text := nullif(trim(coalesce(p_response->>'participant_id', '')), '');
  v_task_id uuid := nullif(p_response->>'task_id', '')::uuid;
begin
  if v_study_id is null or v_participant_id is null or v_task_id is null then raise exception 'study_id, participant_id and task_id are required.'; end if;
  if not private.is_study_published(v_study_id) then raise exception 'This test is not accepting responses.'; end if;
  insert into public.task_responses (
    study_id, participant_id, task_id, task_order, task_text, selected_path,
    skipped, target_path, target_paths, acceptable_paths, match_type, is_correct,
    first_click_path, click_history, depth, click_count, backtrack_count,
    hesitation_flag, time_seconds, submitted_at, updated_at)
  values (
    v_study_id, v_participant_id, v_task_id,
    nullif(p_response->>'task_order', '')::int,
    p_response->>'task_text',
    p_response->>'selected_path',
    coalesce(nullif(p_response->>'skipped', '')::boolean, false),
    p_response->>'target_path',
    p_response->'target_paths',
    p_response->'acceptable_paths',
    p_response->>'match_type',
    nullif(p_response->>'is_correct', '')::boolean,
    p_response->>'first_click_path',
    p_response->'click_history',
    nullif(p_response->>'depth', '')::int,
    nullif(p_response->>'click_count', '')::int,
    nullif(p_response->>'backtrack_count', '')::int,
    nullif(p_response->>'hesitation_flag', '')::boolean,
    nullif(p_response->>'time_seconds', '')::int,
    now(), now())
  on conflict (study_id, participant_id, task_id) do update set
    task_order = excluded.task_order, task_text = excluded.task_text, selected_path = excluded.selected_path,
    skipped = excluded.skipped, target_path = excluded.target_path, target_paths = excluded.target_paths,
    acceptable_paths = excluded.acceptable_paths, match_type = excluded.match_type, is_correct = excluded.is_correct,
    first_click_path = excluded.first_click_path, click_history = excluded.click_history, depth = excluded.depth,
    click_count = excluded.click_count, backtrack_count = excluded.backtrack_count,
    hesitation_flag = excluded.hesitation_flag, time_seconds = excluded.time_seconds, updated_at = now();
end; $$;

create or replace function public.submit_final_response(p_response jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare
  v_study_id uuid := nullif(p_response->>'study_id', '')::uuid;
  v_participant_id text := nullif(trim(coalesce(p_response->>'participant_id', '')), '');
begin
  if v_study_id is null or v_participant_id is null then raise exception 'study_id and participant_id are required.'; end if;
  if not private.is_study_published(v_study_id) then raise exception 'This test is not accepting responses.'; end if;
  insert into public.final_responses (study_id, participant_id, final_answers, submitted_at, updated_at)
  values (v_study_id, v_participant_id, coalesce(p_response->'final_answers', '{}'::jsonb), now(), now())
  on conflict (study_id, participant_id) do update set final_answers = excluded.final_answers, updated_at = now();
end; $$;

create or replace function public.upsert_participant_session(p_study_id uuid, p_participant_id text, p_completed boolean default false) returns void language plpgsql security definer set search_path to '' as $$
declare v_participant_id text := nullif(trim(coalesce(p_participant_id, '')), '');
begin
  if p_study_id is null or v_participant_id is null then raise exception 'study_id and participant_id are required.'; end if;
  if not private.is_study_published(p_study_id) then raise exception 'This test is not accepting responses.'; end if;
  insert into public.participant_sessions (study_id, participant_id, started_at, completed_at)
  values (p_study_id, v_participant_id, now(), case when p_completed then now() else null end)
  on conflict (study_id, participant_id) do update set
    completed_at = case when p_completed then now() else public.participant_sessions.completed_at end;
end; $$;

-- Grants. Row level security still decides which rows each role sees.
revoke all on all tables in schema public from anonymous, authenticated;
grant usage on schema public to anonymous, authenticated;
grant usage on schema private to anonymous, authenticated;
grant select, insert, update, delete on
  public.studies, public.study_trees, public.study_tasks, public.study_final_questions,
  public.participant_sessions, public.task_responses, public.final_responses,
  public.tone_test_settings, public.tone_variants, public.tone_questions,
  public.tone_sessions, public.tone_responses, public.tone_gate_responses
  to authenticated;
grant select, insert on public.feedback to authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.study_trees, public.study_tasks, public.study_final_questions,
  public.tone_test_settings, public.tone_variants, public.tone_questions to anonymous;

revoke execute on all functions in schema public from public, anonymous, authenticated;
revoke execute on all functions in schema private from public, anonymous, authenticated;
grant execute on function private.is_admin(), private.is_study_owner(uuid), private.is_study_published(uuid) to anonymous, authenticated;
grant execute on function
  public.validate_invite_code(text), public.get_public_study(text),
  public.get_tone_session(uuid, text), public.start_tone_session(uuid, text, text),
  public.complete_tone_session(uuid, text, uuid),
  public.submit_tone_response(uuid, text, uuid, uuid, smallint, text, boolean),
  public.submit_tone_gate_response(uuid, text, uuid, text, uuid, text),
  public.submit_task_response(jsonb), public.submit_final_response(jsonb),
  public.upsert_participant_session(uuid, text, boolean)
  to anonymous, authenticated;
grant execute on function
  public.complete_signup(text, text, text, text), public.accept_platform_consent(text),
  public.delete_my_account(), public.admin_feedback_list(), public.admin_study_overview()
  to authenticated;
