// Stage A of universal Aegis: governing actions, not just spending.
// Money becomes optional; rules per action type can require approval,
// cap how often an action runs, restrict which targets it may touch,
// and limit any named measure (litres, kWh, emails...).

import { describe, expect, it } from 'vitest'
import { payloadHash } from '@/lib/server/crypto'
import { evaluate, parseActionRequest, parsePolicy, ValidationError, type PolicyRecord } from '@/lib/server/policy'

// A FloodOS-style policy: no money anywhere.
const flood = parsePolicy({
  allowedScopes: ['pump', 'barrier', 'public_alert', 'read'],
  scopeRules: {
    pump: { approval: 'always', rate: { max: 6, perSeconds: 3600 }, allowedValues: { zone: ['VING1', 'AUSG1'] }, maxPerAction: { litres_per_min: 5000 } },
    barrier: { approval: 'always', rate: { max: 2, perSeconds: 3600 } },
    public_alert: { approval: 'always' },
    read: { approval: 'never' },
  },
})
const act = (scopes: string[], params: Record<string, unknown> | null = null, extra: Record<string, unknown> = {}) =>
  parseActionRequest({ action: 'a', scopes, params, ...extra })

describe('money is optional', () => {
  it('accepts a policy with no money settings at all', () => {
    expect(flood.perActionCapCents).toBeNull()
    expect(flood.windowCapCents).toBeNull()
  })

  it('lets a money-free agent act, and blocks it from spending anything', () => {
    expect(evaluate(flood, act(['read']), 0).decision).toBe('ALLOWED')
    expect(evaluate(flood, parseActionRequest({ action: 'buy', cost: 5, scopes: ['read'] }), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'spend' })
  })

  it('keeps money agents exactly as before', () => {
    const money = parsePolicy({ perActionCap: 500, windowCap: 600, approvalThreshold: 100, allowedScopes: ['payments'] })
    expect(money.perActionCapCents).toBe(50_000)
    expect(evaluate(money, parseActionRequest({ action: 'pay', cost: 450, scopes: ['payments'] }), 0).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate(money, parseActionRequest({ action: 'pay', cost: 900, scopes: ['payments'] }), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'per_action_cap' })
  })
})

describe('allowed values (which targets an action may touch)', () => {
  it('allows listed values and blocks anything else, including a missing value', () => {
    expect(evaluate(flood, act(['pump'], { zone: 'VING1' }, { measures: { litres_per_min: 100 } }), 0).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate(flood, act(['pump'], { zone: 'MACG1' }, { measures: { litres_per_min: 100 } }), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'params' })
    expect(evaluate(flood, act(['pump'], null, { measures: { litres_per_min: 100 } }), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'params' })
  })
})

describe('measures (any unit, not just dollars)', () => {
  const ok = { zone: 'VING1' }
  it('blocks above the per-action limit of a measure', () => {
    expect(evaluate(flood, act(['pump'], ok, { measures: { litres_per_min: 6000 } }), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'measure' })
  })

  it('fails closed when a governed measure is not reported', () => {
    expect(evaluate(flood, act(['pump'], ok), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'measure' })
  })

  it('can hold for approval over a threshold in any measure', () => {
    const p = parsePolicy({ allowedScopes: ['email'], scopeRules: { email: { approval: 'over', measure: 'recipients', threshold: 50 } } })
    expect(evaluate(p, act(['email'], null, { measures: { recipients: 10 } }), 0).decision).toBe('ALLOWED')
    expect(evaluate(p, act(['email'], null, { measures: { recipients: 500 } }), 0)).toMatchObject({ decision: 'REQUIRES_APPROVAL', rule: 'approval' })
    expect(evaluate(p, act(['email']), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'measure' })
  })
})

describe('rate limits per action type', () => {
  const pump = act(['pump'], { zone: 'VING1' }, { measures: { litres_per_min: 100 } })
  it('blocks once the action type has run its maximum in the window', () => {
    expect(evaluate(flood, pump, 0, false, { pump: 5 }).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate(flood, pump, 0, false, { pump: 6 })).toMatchObject({ decision: 'BLOCKED', rule: 'rate' })
  })

  it('re-checks the rate on release, like every hard limit', () => {
    expect(evaluate(flood, pump, 0, true, { pump: 5 }).decision).toBe('ALLOWED')
    expect(evaluate(flood, pump, 0, true, { pump: 6 })).toMatchObject({ decision: 'BLOCKED', rule: 'rate' })
  })

  it('does not limit action types without a rate rule', () => {
    expect(evaluate(flood, act(['read']), 0, false, { read: 10_000 }).decision).toBe('ALLOWED')
  })
})

describe('hard-limit order is fixed and approval comes last', () => {
  it('blocks an undeclared action type before looking at anything else', () => {
    expect(evaluate(flood, act(['override_interlock']), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'scope' })
  })
})

describe('validation', () => {
  const base = { allowedScopes: ['pump'] }
  it('rejects malformed rule fields', () => {
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { rate: { max: 0, perSeconds: 3600 } } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { rate: { max: 2, perSeconds: 5 } } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { allowedValues: { zone: [] } } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { allowedValues: { zone: [{ nested: 1 }] } } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { maxPerAction: { 'bad name!': 1 } } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { maxPerAction: { usd: 1 } } } })).toThrow(ValidationError) // money uses perActionCap
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { approval: 'over', measure: 'litres' } } })).toThrow(ValidationError)
  })

  it('rejects malformed measures on a request', () => {
    expect(() => parseActionRequest({ action: 'a', measures: { litres: -1 } })).toThrow(ValidationError)
    expect(() => parseActionRequest({ action: 'a', measures: { usd: 5 } })).toThrow(ValidationError) // money is `cost`
    expect(() => parseActionRequest({ action: 'a', measures: [1] })).toThrow(ValidationError)
  })

  it('accepts a rule with only a rate, falling back to the agent-wide approval rule', () => {
    const p = parsePolicy({ allowedScopes: ['sync'], alwaysRequireApproval: true, scopeRules: { sync: { rate: { max: 1, perSeconds: 60 } } } })
    expect(evaluate(p, act(['sync']), 0).decision).toBe('REQUIRES_APPROVAL')
  })
})

describe('approval binding covers measures', () => {
  it('changes the payload hash when a measure changes, and keeps old hashes stable', () => {
    const base = { agentId: 'x', action: 'pump', amountCents: 0, scopes: ['pump'], params: { zone: 'VING1' } }
    const legacy = payloadHash(base)
    expect(payloadHash({ ...base, measures: {} })).toBe(legacy)
    expect(payloadHash({ ...base, measures: { litres_per_min: 100 } })).not.toBe(payloadHash({ ...base, measures: { litres_per_min: 5000 } }))
  })
})

// Type-level guard: PolicyRecord now allows null money settings.
const _noMoney: PolicyRecord = { ...flood }
void _noMoney

describe('approvers per action type', () => {
  it('parses 1-5 approvers and reports how many people a held action needs', () => {
    const p = parsePolicy({ allowedScopes: ['alert', 'pump'], scopeRules: { alert: { approval: 'always', approvers: 2 }, pump: { approval: 'always' } } })
    expect(evaluate(p, act(['alert']), 0)).toMatchObject({ decision: 'REQUIRES_APPROVAL', requiredApprovals: 2 })
    expect(evaluate(p, act(['pump']), 0)).toMatchObject({ decision: 'REQUIRES_APPROVAL', requiredApprovals: 1 })
    expect(evaluate(p, act(['pump', 'alert']), 0)).toMatchObject({ requiredApprovals: 2 }) // strictest wins
    for (const bad of [0, 6, 1.5, '2']) {
      expect(() => parsePolicy({ allowedScopes: ['alert'], scopeRules: { alert: { approvers: bad } } })).toThrow(ValidationError)
    }
  })
})
