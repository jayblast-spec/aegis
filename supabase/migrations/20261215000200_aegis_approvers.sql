-- Universal Aegis, stage B: approval by one or more people, by choice.
--
-- A one-person business keeps approving alone (the default is 1 approval).
-- An owner may add people ("approvers"), each with their own key that can
-- only see and vote on the approval queue. A rule per action type can ask
-- for N approvals (1-5); N distinct people must approve, any one "deny"
-- denies, and a vote can never be changed or removed.

create table if not exists aegis.approvers (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references aegis.owners (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  key_hash    text not null unique check (char_length(key_hash) = 64),
  key_prefix  text not null,
  status      text not null default 'active' check (status in ('active', 'revoked')),
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);
create index if not exists approvers_owner_idx on aegis.approvers (owner_id, status);

-- One row per person per pending action. voter = 'owner' or an approver id.
create table if not exists aegis.approval_votes (
  id                 bigint generated always as identity primary key,
  pending_action_id  uuid not null references aegis.pending_actions (id) on delete cascade,
  owner_id           uuid not null references aegis.owners (id) on delete cascade,
  voter              text not null check (voter = 'owner' or voter ~ '^[0-9a-f-]{36}$'),
  approve            boolean not null,
  created_at         timestamptz not null default clock_timestamp(),
  unique (pending_action_id, voter)
);
create index if not exists approval_votes_pending_idx on aegis.approval_votes (pending_action_id);

drop trigger if exists approval_votes_no_update_delete on aegis.approval_votes;
create trigger approval_votes_no_update_delete
  before update or delete on aegis.approval_votes
  for each row execute function aegis.forbid_mutation();

alter table aegis.pending_actions
  add column if not exists required_approvals smallint not null default 1;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pending_required_approvals_range') then
    alter table aegis.pending_actions
      add constraint pending_required_approvals_range check (required_approvals between 1 and 5);
  end if;
end $$;

-- Decision log: approver management events and approver actors.
alter table aegis.decision_log drop constraint if exists decision_log_event_type_check;
alter table aegis.decision_log add constraint decision_log_event_type_check check (event_type in
  ('enforce', 'release', 'approve', 'deny', 'expire', 'revoke', 'policy_set', 'agent_created', 'approver_added', 'approver_revoked', 'cancel'));
alter table aegis.decision_log drop constraint if exists decision_log_actor_type_check;
alter table aegis.decision_log add constraint decision_log_actor_type_check check (actor_type in ('owner', 'agent', 'system', 'approver'));

-- Row-level security: everything is scoped to the owner, as before.
alter table aegis.approvers      enable row level security;
alter table aegis.approval_votes enable row level security;

drop policy if exists approvers_owner on aegis.approvers;
create policy approvers_owner on aegis.approvers for all to aegis_app
  using (owner_id = aegis.current_owner()) with check (owner_id = aegis.current_owner());

drop policy if exists approval_votes_read on aegis.approval_votes;
create policy approval_votes_read on aegis.approval_votes for select to aegis_app
  using (owner_id = aegis.current_owner());
drop policy if exists approval_votes_append on aegis.approval_votes;
create policy approval_votes_append on aegis.approval_votes for insert to aegis_app
  with check (owner_id = aegis.current_owner());

-- Pre-auth lookup by key hash (security definer), like owners and agents.
create or replace function aegis.resolve_approver(p_key_hash text)
returns table (approver_id uuid, owner_id uuid, status text, name text)
language sql stable security definer
set search_path = aegis, pg_temp
as $$ select id, owner_id, status, name from aegis.approvers where key_hash = p_key_hash $$;

revoke all on function aegis.resolve_approver(text) from public;
grant execute on function aegis.resolve_approver(text) to aegis_app;

revoke all on aegis.approvers, aegis.approval_votes from public;
grant select, insert, update on aegis.approvers      to aegis_app;
grant select, insert         on aegis.approval_votes to aegis_app;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on aegis.approvers, aegis.approval_votes from %I', r);
      execute format('revoke all on function aegis.resolve_approver(text) from %I', r);
    end if;
  end loop;
end
$$;
