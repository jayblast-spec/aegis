-- Approval rules per action type (scope), as a general Aegis feature.
--
-- Each key is a scope from allowed_scopes; each value is one of
--   {"approval":"always"}
--   {"approval":"never"}
--   {"approval":"over","thresholdCents":<integer cents>}
-- A scope rule overrides the agent-wide approval rule for that scope only.
-- Hard limits (per-action cap, scope allow-list, rolling window) are checked
-- first and are never relaxed by a scope rule. '{}' = behaviour unchanged.
-- Validation of the shape lives in lib/server/policy.ts (parseScopeRules);
-- the constraint below only guarantees the stored value is a JSON object.

alter table aegis.policies
  add column if not exists scope_rules jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'policies_scope_rules_is_object') then
    alter table aegis.policies
      add constraint policies_scope_rules_is_object check (jsonb_typeof(scope_rules) = 'object');
  end if;
end $$;
