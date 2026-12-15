// Pure policy logic: input validation and the decision function.
// No I/O here, so every rule is unit-testable in isolation.
//
// Aegis governs actions. Money is one optional measure among many: an agent
// that never spends sets no money limits and is blocked from spending at all.

export type Decision = 'ALLOWED' | 'BLOCKED' | 'REQUIRES_APPROVAL'

export type ParamValue = string | number | boolean

/**
 * Rule for one action type (scope). Every field is optional.
 * - approval: overrides the agent-wide approval rule for this scope only.
 *   'over' holds when a measure exceeds a threshold: money (thresholdCents)
 *   or any named measure (measure + threshold).
 * - rate: hard limit on how many times this action type may run per window.
 * - allowedValues: hard limit on which values named request params may take.
 * - maxPerAction: hard per-action limit on named measures (litres, kWh, ...).
 * Hard limits are checked before approval and re-checked on release.
 */
export interface ScopeRule {
  approval?: 'always' | 'never' | 'over'
  thresholdCents?: number
  measure?: string
  threshold?: number
  rate?: { max: number; perSeconds: number }
  allowedValues?: Record<string, ParamValue[]>
  maxPerAction?: Record<string, number>
  /** Hard limit: the only action names this type may carry (stops a rogue agent mislabelling a dangerous action as a harmless type). */
  allowedActions?: string[]
  /** How many different people must approve when this type is held (1-5, default 1). */
  approvers?: number
}

export interface PolicyRecord {
  /** null = this agent may not spend money at all */
  perActionCapCents: number | null
  windowCapCents: number | null
  windowSeconds: number
  approvalThresholdCents: number | null
  alwaysRequireApproval: boolean
  allowedScopes: string[]
  scopeRules: Record<string, ScopeRule>
}

export interface ActionRequest {
  action: string
  amountCents: number
  scopes: string[]
  params: Record<string, unknown> | null
  /** Named measures of this action (never money: money is `cost`). */
  measures: Record<string, number>
}

export class ValidationError extends Error {}

const MAX_DOLLARS = 1_000_000_000
const MAX_MEASURE = 1e15
const SCOPE_RE = /^[A-Za-z0-9_.:-]{1,64}$/
const NAME_RE = /^[A-Za-z0-9_.-]{1,64}$/
// Names that could reach Object.prototype and silently drop or smuggle a rule.
const RESERVED = new Set(['__proto__', 'constructor', 'prototype'])
const POLICY_KEYS = new Set(['perActionCap', 'spendingCap', 'windowCap', 'windowSeconds', 'approvalThreshold', 'alwaysRequireApproval', 'allowedScopes', 'scopeRules'])
const RULE_KEYS = new Set(['approval', 'measure', 'threshold', 'rate', 'allowedValues', 'maxPerAction', 'allowedActions', 'approvers'])
export const MAX_APPROVERS = 5
const RATE_KEYS = new Set(['max', 'perSeconds'])

/** A typo must never silently weaken a policy, so unknown fields are rejected. */
function rejectUnknownKeys(obj: Record<string, unknown>, allowed: Set<string>, field: string) {
  for (const k of Object.keys(obj)) if (!allowed.has(k)) throw new ValidationError(`${field} has an unknown field "${k}"`)
}

export function dollarsToCents(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_DOLLARS) {
    throw new ValidationError(`${field} must be a number between 0 and ${MAX_DOLLARS}`)
  }
  return Math.round(value * 100)
}

function measureAmount(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_MEASURE) {
    throw new ValidationError(`${field} must be a number between 0 and ${MAX_MEASURE}`)
  }
  return value
}

function measureName(name: string, field: string): string {
  if (!NAME_RE.test(name) || RESERVED.has(name)) throw new ValidationError(`${field} has an invalid measure name "${name}"`)
  if (name.toLowerCase() === 'usd') throw new ValidationError(`${field}: money is not a named measure; use cost / perActionCap / approvalThreshold`)
  return name
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

export function parseScopes(value: unknown, field: string): string[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 64) throw new ValidationError(`${field} must be an array of at most 64 scopes`)
  const out = new Set<string>()
  for (const s of value) {
    if (typeof s !== 'string' || !SCOPE_RE.test(s) || RESERVED.has(s)) throw new ValidationError(`${field} contains an invalid scope`)
    out.add(s)
  }
  return [...out].sort()
}

export interface PolicyInput {
  perActionCap?: number
  spendingCap?: number // alias of perActionCap kept for the original API shape
  windowCap?: number
  windowSeconds?: number
  approvalThreshold?: number | null
  alwaysRequireApproval?: boolean
  allowedScopes?: string[]
  /**
   * e.g. { pump: { approval: 'always', rate: { max: 6, perSeconds: 3600 }, allowedValues: { zone: ['VING1'] },
   *                maxPerAction: { litres_per_min: 5000 } },
   *        email: { approval: 'over', measure: 'recipients', threshold: 50 },
   *        purchase: { approval: 'over', threshold: 200 } }   // threshold without measure = dollars
   */
  scopeRules?: Record<string, unknown>
}

function parseOneRule(scope: string, raw: unknown): ScopeRule {
  const at = `policy.scopeRules.${scope}`
  if (!isPlainObject(raw)) throw new ValidationError(`${at} must be an object`)
  const r = raw as Record<string, unknown>
  rejectUnknownKeys(r, RULE_KEYS, at)
  const out: ScopeRule = {}

  if (r.approval !== undefined) {
    if (r.approval === 'always' || r.approval === 'never') out.approval = r.approval
    else if (r.approval === 'over') {
      out.approval = 'over'
      if (r.measure === undefined || r.measure === null) {
        out.thresholdCents = dollarsToCents(r.threshold, `${at}.threshold`)
      } else {
        if (typeof r.measure !== 'string') throw new ValidationError(`${at}.measure must be a string`)
        out.measure = measureName(r.measure, `${at}.measure`)
        out.threshold = measureAmount(r.threshold, `${at}.threshold`)
      }
    } else throw new ValidationError(`${at}.approval must be "always", "never" or "over"`)
  }

  if (r.rate !== undefined) {
    if (!isPlainObject(r.rate)) throw new ValidationError(`${at}.rate must be { max, perSeconds }`)
    rejectUnknownKeys(r.rate, RATE_KEYS, `${at}.rate`)
    const { max, perSeconds } = r.rate as { max?: unknown; perSeconds?: unknown }
    if (typeof max !== 'number' || !Number.isInteger(max) || max < 1 || max > 1_000_000) {
      throw new ValidationError(`${at}.rate.max must be an integer between 1 and 1000000`)
    }
    if (typeof perSeconds !== 'number' || !Number.isInteger(perSeconds) || perSeconds < 60 || perSeconds > 2_592_000) {
      throw new ValidationError(`${at}.rate.perSeconds must be an integer between 60 and 2592000`)
    }
    out.rate = { max, perSeconds }
  }

  if (r.allowedValues !== undefined) {
    if (!isPlainObject(r.allowedValues)) throw new ValidationError(`${at}.allowedValues must be an object of lists`)
    const entries = Object.entries(r.allowedValues)
    if (entries.length === 0 || entries.length > 16) throw new ValidationError(`${at}.allowedValues must name 1 to 16 params`)
    const av: Record<string, ParamValue[]> = {}
    for (const [param, list] of entries.sort(([a], [b]) => a.localeCompare(b))) {
      if (!NAME_RE.test(param) || RESERVED.has(param)) throw new ValidationError(`${at}.allowedValues has an invalid param name "${param}"`)
      if (!Array.isArray(list) || list.length === 0 || list.length > 100) {
        throw new ValidationError(`${at}.allowedValues.${param} must be a list of 1 to 100 values`)
      }
      for (const v of list) {
        const ok = (typeof v === 'string' && v.length <= 200) || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))
        if (!ok) throw new ValidationError(`${at}.allowedValues.${param} may only hold strings, numbers or booleans`)
      }
      av[param] = [...list] as ParamValue[]
    }
    out.allowedValues = av
  }

  if (r.maxPerAction !== undefined) {
    if (!isPlainObject(r.maxPerAction)) throw new ValidationError(`${at}.maxPerAction must be an object of measure limits`)
    const entries = Object.entries(r.maxPerAction)
    if (entries.length === 0 || entries.length > 16) throw new ValidationError(`${at}.maxPerAction must name 1 to 16 measures`)
    const mp: Record<string, number> = {}
    for (const [m, limit] of entries.sort(([a], [b]) => a.localeCompare(b))) {
      mp[measureName(m, `${at}.maxPerAction`)] = measureAmount(limit, `${at}.maxPerAction.${m}`)
    }
    out.maxPerAction = mp
  }

  if (r.allowedActions !== undefined) {
    if (!Array.isArray(r.allowedActions) || r.allowedActions.length === 0 || r.allowedActions.length > 100) {
      throw new ValidationError(`${at}.allowedActions must be a list of 1 to 100 action names`)
    }
    const names = new Set<string>()
    for (const a of r.allowedActions) {
      if (typeof a !== 'string' || a.trim().length === 0 || a.length > 200) throw new ValidationError(`${at}.allowedActions contains an invalid action name`)
      names.add(a)
    }
    out.allowedActions = [...names].sort()
  }

  if (r.approvers !== undefined) {
    if (typeof r.approvers !== 'number' || !Number.isInteger(r.approvers) || r.approvers < 1 || r.approvers > MAX_APPROVERS) {
      throw new ValidationError(`${at}.approvers must be an integer between 1 and ${MAX_APPROVERS}`)
    }
    out.approvers = r.approvers
  }

  if (Object.keys(out).length === 0) throw new ValidationError(`${at} sets no rule`)
  return out
}

export function parseScopeRules(value: unknown, allowedScopes: string[]): Record<string, ScopeRule> {
  if (value === undefined || value === null) return {}
  if (!isPlainObject(value)) throw new ValidationError('policy.scopeRules must be an object keyed by scope')
  const entries = Object.entries(value)
  if (entries.length > 64) throw new ValidationError('policy.scopeRules may hold at most 64 scopes')
  const allowed = new Set(allowedScopes)
  const out: Record<string, ScopeRule> = {}
  for (const [scope, raw] of entries.sort(([a], [b]) => a.localeCompare(b))) {
    if (!SCOPE_RE.test(scope)) throw new ValidationError('policy.scopeRules contains an invalid scope')
    if (!allowed.has(scope)) throw new ValidationError(`policy.scopeRules has a rule for "${scope}", which is not in allowedScopes`)
    out[scope] = parseOneRule(scope, raw)
  }
  return out
}

export function parsePolicy(input: unknown): PolicyRecord {
  if (!isPlainObject(input)) throw new ValidationError('policy must be an object')
  rejectUnknownKeys(input, POLICY_KEYS, 'policy')
  const p = input as PolicyInput
  const perActionRaw = p.perActionCap ?? p.spendingCap
  const perActionCapCents = perActionRaw === undefined || perActionRaw === null ? null : dollarsToCents(perActionRaw, 'policy.perActionCap')
  const windowCapCents =
    p.windowCap === undefined || p.windowCap === null ? perActionCapCents : dollarsToCents(p.windowCap, 'policy.windowCap')
  if (perActionCapCents === null && windowCapCents !== null) {
    throw new ValidationError('policy.windowCap needs policy.perActionCap (set both to let this agent spend)')
  }
  const windowSeconds = p.windowSeconds === undefined ? 86_400 : p.windowSeconds
  if (!Number.isInteger(windowSeconds) || windowSeconds < 60 || windowSeconds > 2_592_000) {
    throw new ValidationError('policy.windowSeconds must be an integer between 60 and 2592000')
  }
  const approvalThresholdCents =
    p.approvalThreshold === undefined || p.approvalThreshold === null ? null : dollarsToCents(p.approvalThreshold, 'policy.approvalThreshold')
  if (p.alwaysRequireApproval !== undefined && typeof p.alwaysRequireApproval !== 'boolean') {
    throw new ValidationError('policy.alwaysRequireApproval must be a boolean')
  }
  const allowedScopes = parseScopes(p.allowedScopes ?? [], 'policy.allowedScopes')
  // Fail closed: a policy must grant something concrete.
  if (perActionCapCents === null && allowedScopes.length === 0) {
    throw new ValidationError('policy must allow at least one action type (allowedScopes) or set a spending cap (perActionCap)')
  }
  return {
    perActionCapCents,
    windowCapCents,
    windowSeconds,
    approvalThresholdCents,
    alwaysRequireApproval: p.alwaysRequireApproval ?? false,
    allowedScopes,
    scopeRules: parseScopeRules(p.scopeRules, allowedScopes),
  }
}

export function parseActionRequest(body: Record<string, unknown>): ActionRequest {
  const action = body.action
  if (typeof action !== 'string' || action.trim().length === 0 || action.length > 200) {
    throw new ValidationError('action must be a non-empty string of at most 200 characters')
  }
  const amountCents = body.cost === undefined || body.cost === null ? 0 : dollarsToCents(body.cost, 'cost')
  const scopes = parseScopes(body.scopes, 'scopes')
  let params: Record<string, unknown> | null = null
  if (body.params !== undefined && body.params !== null) {
    if (!isPlainObject(body.params)) throw new ValidationError('params must be a JSON object')
    if (JSON.stringify(body.params).length > 8_192) throw new ValidationError('params must be at most 8 KB')
    params = body.params
  }
  const measures: Record<string, number> = {}
  if (body.measures !== undefined && body.measures !== null) {
    if (!isPlainObject(body.measures)) throw new ValidationError('measures must be an object of named numbers')
    const entries = Object.entries(body.measures)
    if (entries.length > 16) throw new ValidationError('measures may name at most 16 measures')
    for (const [m, v] of entries) measures[measureName(m, 'measures')] = measureAmount(v, `measures.${m}`)
  }
  return { action, amountCents, scopes, params, measures }
}

export interface Evaluation {
  decision: Decision
  reason: string
  /** When held: how many different people must approve (the most any requested type asks for). */
  requiredApprovals?: number
  rule: 'spend' | 'per_action_cap' | 'scope' | 'action' | 'params' | 'measure' | 'window_cap' | 'rate' | 'approval' | 'within_policy'
}

export const fmt = (cents: number) => `$${(cents / 100).toFixed(2)}`

const blocked = (rule: Evaluation['rule'], reason: string): Evaluation => ({ decision: 'BLOCKED', rule, reason })

/** The agent-wide approval rule, expressed as a ScopeRule (used for scopes without their own approval). */
function agentWideRule(policy: PolicyRecord): ScopeRule {
  if (policy.alwaysRequireApproval) return { approval: 'always' }
  if (policy.approvalThresholdCents !== null) return { approval: 'over', thresholdCents: policy.approvalThresholdCents }
  return { approval: 'never' }
}

/** Why a rule holds the action, or null when it lets it through. */
function holdReason(rule: ScopeRule, req: ActionRequest, scope: string | null): string | null {
  const what = scope ? `Action type "${scope}"` : 'Policy'
  if (rule.approval === 'always') return `${what} requires human approval for every action`
  if (rule.approval === 'over') {
    if (rule.measure !== undefined) {
      const v = req.measures[rule.measure] ?? 0
      if (v > (rule.threshold ?? 0)) return `${rule.measure} ${v} exceeds the "${scope}" approval threshold ${rule.threshold}. Human approval required.`
    } else if (rule.thresholdCents !== undefined && req.amountCents > rule.thresholdCents) {
      return `Cost ${fmt(req.amountCents)} exceeds ${scope ? `the "${scope}" approval threshold` : 'approval threshold'} ${fmt(rule.thresholdCents)}. Human approval required.`
    }
  }
  return null
}

/**
 * Hard limits first, in a fixed order, then the approval rule:
 *   money (spend permission, per-action cap) -> action types (allow-list) ->
 *   action names -> allowed values -> measures -> rolling money window ->
 *   rate per action type -> approval.
 * `skipApproval` is used when releasing an action the owner already approved:
 * every hard limit is still re-checked. `scopeCounts` holds how many times each
 * requested action type already ran within its own rate window.
 */
export function evaluate(
  policy: PolicyRecord,
  req: ActionRequest,
  spentInWindowCents: number,
  skipApproval = false,
  scopeCounts: Record<string, number> = {},
): Evaluation {
  const rules = policy.scopeRules ?? {}
  const measures = req.measures ?? {}

  // 1. money
  if (policy.perActionCapCents === null) {
    if (req.amountCents > 0) return blocked('spend', `This agent is not permitted to spend money (cost ${fmt(req.amountCents)} requested)`)
    if (req.scopes.length === 0) return blocked('scope', 'Request must declare its action type (scopes)')
  } else if (req.amountCents > policy.perActionCapCents) {
    return blocked('per_action_cap', `Cost ${fmt(req.amountCents)} exceeds per-action cap ${fmt(policy.perActionCapCents)}`)
  }

  // 2. action types
  const allowed = new Set(policy.allowedScopes)
  const denied = req.scopes.filter(s => !allowed.has(s))
  if (denied.length > 0) return blocked('scope', `Requested scopes not permitted: ${denied.join(', ')}`)

  // 3. action names, allowed values, measures (per action type)
  for (const s of req.scopes) {
    const r = rules[s]
    if (!r) continue
    if (r.allowedActions && !r.allowedActions.includes(req.action)) {
      return blocked('action', `Action "${req.action}" is not allowed under type "${s}"; allowed: ${r.allowedActions.join(', ')}`)
    }
    for (const [param, list] of Object.entries(r.allowedValues ?? {})) {
      const v = req.params?.[param]
      if (v === undefined || v === null) return blocked('params', `Action type "${s}" requires "${param}" (one of: ${list.join(', ')})`)
      if (!list.some(x => x === v)) return blocked('params', `Action type "${s}" may not use ${param}=${JSON.stringify(v)}; allowed: ${list.join(', ')}`)
    }
    const governed = new Set([...Object.keys(r.maxPerAction ?? {}), ...(r.approval === 'over' && r.measure ? [r.measure] : [])])
    for (const m of governed) {
      if (measures[m] === undefined) return blocked('measure', `Action type "${s}" must report the measure "${m}"`)
    }
    for (const [m, limit] of Object.entries(r.maxPerAction ?? {})) {
      if (measures[m] > limit) return blocked('measure', `${m} ${measures[m]} exceeds the "${s}" per-action limit ${limit}`)
    }
  }

  // 5. rolling money window
  if (policy.windowCapCents !== null && spentInWindowCents + req.amountCents > policy.windowCapCents) {
    return blocked(
      'window_cap',
      `Rolling-window cap: ${fmt(spentInWindowCents)} already spent in the last ${policy.windowSeconds}s; ${fmt(req.amountCents)} more would exceed ${fmt(policy.windowCapCents)}`,
    )
  }

  // 6. rate per action type
  for (const s of req.scopes) {
    const rate = rules[s]?.rate
    if (rate && (scopeCounts[s] ?? 0) >= rate.max) {
      return blocked('rate', `Action type "${s}" already ran ${scopeCounts[s]} time(s) in the last ${rate.perSeconds}s; limit is ${rate.max}`)
    }
  }

  // 7. approval: each scope uses its own approval rule if set, otherwise the
  //    agent-wide rule. The strictest outcome wins.
  if (!skipApproval) {
    const checks: Array<{ rule: ScopeRule; scope: string | null }> =
      req.scopes.length === 0
        ? [{ rule: agentWideRule(policy), scope: null }]
        : req.scopes.map(s => (rules[s]?.approval ? { rule: rules[s], scope: s } : { rule: agentWideRule(policy), scope: null }))
    checks.sort((a, b) => Number(b.rule.approval === 'always') - Number(a.rule.approval === 'always'))
    for (const c of checks) {
      const reason = holdReason(c.rule, req, c.scope)
      if (reason) {
        const requiredApprovals = Math.max(1, ...req.scopes.map(s => rules[s]?.approvers ?? 1))
        return { decision: 'REQUIRES_APPROVAL', rule: 'approval', reason, requiredApprovals }
      }
    }
  }
  return { decision: 'ALLOWED', rule: 'within_policy', reason: skipApproval ? 'Approved by owner and within hard limits' : 'Within policy limits' }
}

/** The most approvers any rule in this policy can ask for (used to check the owner has enough people). */
export function maxApproversRequired(policy: PolicyRecord): number {
  return Math.max(1, ...Object.values(policy.scopeRules ?? {}).map(r => r.approvers ?? 1))
}
