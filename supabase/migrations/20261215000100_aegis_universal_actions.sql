-- Universal Aegis, stage A: govern actions, not only spending.
--
-- 1. Money becomes optional. A NULL per-action cap means the agent may not
--    spend at all (any non-zero cost is blocked); existing rows keep their caps.
-- 2. The decision log records which action types (scopes) and named measures
--    each decision covered. Rate limits per action type count the rows that
--    actually ran (counts_toward_spend), using the existing partial index.
-- Scope rule shapes (rate, allowedValues, maxPerAction, approval over a named
-- measure) live inside policies.scope_rules (jsonb) and are validated in
-- lib/server/policy.ts.

alter table aegis.policies alter column per_action_cap_cents drop not null;
alter table aegis.policies alter column window_cap_cents drop not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'policies_window_needs_cap') then
    alter table aegis.policies
      add constraint policies_window_needs_cap check (window_cap_cents is null or per_action_cap_cents is not null);
  end if;
end $$;

alter table aegis.decision_log add column if not exists scopes text[];
alter table aegis.decision_log add column if not exists measures jsonb;

create index if not exists decision_log_agent_scopes_idx
  on aegis.decision_log using gin (scopes) where counts_toward_spend;
