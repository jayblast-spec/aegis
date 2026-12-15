-- AegisTrust Connect: an app or agent connects with one button, no keys to copy.
--
-- 1. The app sends its user to aegistrust.digital/connect with what it wants
--    to do and a PKCE code challenge (S256).
-- 2. The person, signed in to AegisTrust, chooses per action: always ask
--    first, allow, or never, and who approves. Approving stores a grant here
--    and hands the app a one-time code (5 minutes, single use).
-- 3. The app exchanges the code plus its PKCE verifier for its own agent key
--    (and an approver key only if the person chose "operators in the app
--    approve"). Keys are created at that moment and never stored in clear.

create table if not exists aegis.connect_grants (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references aegis.owners (id) on delete cascade,
  app_name        text not null check (char_length(app_name) between 1 and 80),
  redirect_uri    text not null check (char_length(redirect_uri) between 8 and 500),
  code_hash       text not null unique check (char_length(code_hash) = 64),
  code_challenge  text not null check (code_challenge ~ '^[A-Za-z0-9_-]{43}$'),
  policy          jsonb not null,
  approver_name   text check (approver_name is null or char_length(approver_name) between 1 and 80),
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null,
  used_at         timestamptz,
  agent_id        uuid references aegis.agents (id) on delete set null
);
create index if not exists connect_grants_owner_idx on aegis.connect_grants (owner_id, created_at desc);
create index if not exists connect_grants_agent_idx on aegis.connect_grants (agent_id);

alter table aegis.connect_grants enable row level security;
drop policy if exists connect_grants_owner on aegis.connect_grants;
create policy connect_grants_owner on aegis.connect_grants for all to aegis_app
  using (owner_id = aegis.current_owner()) with check (owner_id = aegis.current_owner());

-- Pre-auth claim by code hash (security definer): marks the grant used in the
-- same statement, so a code can never be exchanged twice, even concurrently.
create or replace function aegis.claim_connect_grant(p_code_hash text)
returns table (grant_id uuid, owner_id uuid, app_name text, redirect_uri text, code_challenge text,
               policy jsonb, approver_name text, expires_at timestamptz)
language sql volatile security definer
set search_path = aegis, pg_temp
as $$
  update aegis.connect_grants g set used_at = now()
   where g.code_hash = p_code_hash and g.used_at is null
  returning g.id, g.owner_id, g.app_name, g.redirect_uri, g.code_challenge, g.policy, g.approver_name, g.expires_at
$$;

revoke all on function aegis.claim_connect_grant(text) from public;
grant execute on function aegis.claim_connect_grant(text) to aegis_app;

-- Decision log: a connection is its own, visible event.
alter table aegis.decision_log drop constraint if exists decision_log_event_type_check;
alter table aegis.decision_log add constraint decision_log_event_type_check check (event_type in
  ('enforce', 'release', 'approve', 'deny', 'expire', 'revoke', 'policy_set', 'agent_created',
   'approver_added', 'approver_revoked', 'cancel', 'app_connected'));

revoke all on aegis.connect_grants from public;
grant select, insert, update on aegis.connect_grants to aegis_app;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on aegis.connect_grants from %I', r);
      execute format('revoke all on function aegis.claim_connect_grant(text) from %I', r);
    end if;
  end loop;
end
$$;
