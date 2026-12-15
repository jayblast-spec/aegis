import { describe, expect, it } from 'vitest'
import { canonicalJson, generateSecret, payloadHash, secretKind, sha256Hex } from '@/lib/server/crypto'
import { evaluate, parseActionRequest, parsePolicy, ValidationError, type PolicyRecord } from '@/lib/server/policy'

const policy: PolicyRecord = {
  perActionCapCents: 10_000,
  windowCapCents: 20_000,
  windowSeconds: 86_400,
  approvalThresholdCents: 5_000,
  alwaysRequireApproval: false,
  allowedScopes: ['query', 'read', 'write'],
  scopeRules: {},
}
const req = (amountCents: number, scopes: string[] = ['read']) => ({ action: 'a', amountCents, scopes, params: null, measures: {} })

describe('evaluate (pure decision function)', () => {
  it('allows an action within every limit', () => {
    expect(evaluate(policy, req(2_500), 0).decision).toBe('ALLOWED')
  })

  it('blocks above the per-action cap before anything else', () => {
    const ev = evaluate(policy, req(15_000, ['exfiltrate']), 0)
    expect(ev).toMatchObject({ decision: 'BLOCKED', rule: 'per_action_cap' })
  })

  it('blocks scopes outside the allow-list', () => {
    expect(evaluate(policy, req(100, ['read', 'banking_transfer']), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'scope' })
  })

  it('blocks when the rolling window would be exceeded (task-splitting)', () => {
    expect(evaluate(policy, req(4_500), 18_000)).toMatchObject({ decision: 'BLOCKED', rule: 'window_cap' })
    expect(evaluate(policy, req(2_000), 18_000).decision).toBe('ALLOWED')
  })

  it('requires approval above the threshold, and always when configured', () => {
    expect(evaluate(policy, req(7_500), 0).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate(policy, req(5_000), 0).decision).toBe('ALLOWED') // threshold is strictly "over"
    expect(evaluate({ ...policy, alwaysRequireApproval: true }, req(0), 0).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate({ ...policy, approvalThresholdCents: null }, req(9_000), 0).decision).toBe('ALLOWED')
  })

  it('release (skipApproval) still enforces hard limits', () => {
    expect(evaluate(policy, req(7_500), 0, true).decision).toBe('ALLOWED')
    expect(evaluate(policy, req(7_500), 15_000, true)).toMatchObject({ decision: 'BLOCKED', rule: 'window_cap' })
  })
})

describe('approval rules per action type (scope)', () => {
  // A FloodOS-style agent: physical actuation always needs a person, small
  // purchases go through, reads never wait. Hard limits still apply to all.
  const ops: PolicyRecord = {
    ...policy,
    approvalThresholdCents: 5_000,
    allowedScopes: ['pump', 'purchase', 'read'],
    scopeRules: {
      pump: { approval: 'always' },
      purchase: { approval: 'over', thresholdCents: 20_00 },
      read: { approval: 'never' },
    },
  }

  it('holds an "always" scope even at zero cost', () => {
    expect(evaluate(ops, req(0, ['pump']), 0)).toMatchObject({ decision: 'REQUIRES_APPROVAL', rule: 'approval' })
  })

  it('uses the scope threshold instead of the agent-wide one', () => {
    expect(evaluate(ops, req(1_500, ['purchase']), 0).decision).toBe('ALLOWED')
    expect(evaluate(ops, req(2_500, ['purchase']), 0)).toMatchObject({ decision: 'REQUIRES_APPROVAL', rule: 'approval' })
  })

  it('lets a "never" scope through without approval, even above the agent-wide threshold', () => {
    expect(evaluate(ops, req(7_500, ['read']), 0).decision).toBe('ALLOWED')
  })

  it('applies the strictest rule when a request spans several scopes', () => {
    expect(evaluate(ops, req(0, ['read', 'pump']), 0).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate(ops, req(2_500, ['read', 'purchase']), 0).decision).toBe('REQUIRES_APPROVAL')
  })

  it('falls back to the agent-wide rule for scopes without their own rule', () => {
    const partial: PolicyRecord = { ...ops, allowedScopes: ['pump', 'write'], scopeRules: { pump: { approval: 'always' } } }
    expect(evaluate(partial, req(7_500, ['write']), 0).decision).toBe('REQUIRES_APPROVAL') // agent threshold $50
    expect(evaluate(partial, req(2_500, ['write']), 0).decision).toBe('ALLOWED')
    expect(evaluate({ ...partial, alwaysRequireApproval: true }, req(0, ['write']), 0).decision).toBe('REQUIRES_APPROVAL')
  })

  it('never relaxes hard limits: caps, allow-list and rolling window still block first', () => {
    expect(evaluate(ops, req(15_000, ['read']), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'per_action_cap' })
    expect(evaluate(ops, req(0, ['read', 'delete']), 0)).toMatchObject({ decision: 'BLOCKED', rule: 'scope' })
    expect(evaluate(ops, req(4_500, ['read']), 18_000)).toMatchObject({ decision: 'BLOCKED', rule: 'window_cap' })
  })

  it('release (skipApproval) is unaffected by scope rules but re-checks hard limits', () => {
    expect(evaluate(ops, req(0, ['pump']), 0, true).decision).toBe('ALLOWED')
    expect(evaluate(ops, req(4_500, ['pump']), 18_000, true)).toMatchObject({ decision: 'BLOCKED', rule: 'window_cap' })
  })

  it('behaves exactly as before when no scope rules are set', () => {
    expect(evaluate(policy, req(7_500), 0).decision).toBe('REQUIRES_APPROVAL')
    expect(evaluate(policy, req(2_500), 0).decision).toBe('ALLOWED')
  })
})

describe('input validation', () => {
  it('parses dollars to integer cents and defaults the window', () => {
    expect(parsePolicy({ spendingCap: 100.5, approvalThreshold: 50, allowedScopes: ['b', 'a', 'a'] })).toEqual({
      perActionCapCents: 10_050,
      windowCapCents: 10_050,
      windowSeconds: 86_400,
      approvalThresholdCents: 5_000,
      alwaysRequireApproval: false,
      allowedScopes: ['a', 'b'],
      scopeRules: {},
    })
  })

  it('parses scope rules, with thresholds in dollars', () => {
    const p = parsePolicy({
      perActionCap: 500,
      allowedScopes: ['pump', 'purchase', 'read'],
      scopeRules: { pump: { approval: 'always' }, purchase: { approval: 'over', threshold: 200 }, read: { approval: 'never' } },
    })
    expect(p.scopeRules).toEqual({
      pump: { approval: 'always' },
      purchase: { approval: 'over', thresholdCents: 20_000 },
      read: { approval: 'never' },
    })
  })

  it('rejects malformed scope rules', () => {
    const base = { perActionCap: 500, allowedScopes: ['pump'] }
    expect(() => parsePolicy({ ...base, scopeRules: [] })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { approval: 'sometimes' } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { approval: 'over' } } })).toThrow(ValidationError) // threshold missing
    expect(() => parsePolicy({ ...base, scopeRules: { pump: { approval: 'over', threshold: -1 } } })).toThrow(ValidationError)
    // a rule for a scope the agent is not allowed to use is a configuration mistake, not a silent no-op
    expect(() => parsePolicy({ ...base, scopeRules: { wire: { approval: 'never' } } })).toThrow(ValidationError)
  })

  it('rejects malformed policies and actions', () => {
    expect(() => parsePolicy({ perActionCap: -1 })).toThrow(ValidationError)
    expect(() => parsePolicy({ perActionCap: 1, windowSeconds: 5 })).toThrow(ValidationError)
    expect(() => parsePolicy({ perActionCap: 1, allowedScopes: ['bad scope!'] })).toThrow(ValidationError)
    expect(() => parsePolicy({})).toThrow(ValidationError)
    expect(() => parseActionRequest({ action: '' })).toThrow(ValidationError)
    expect(() => parseActionRequest({ action: 'x', cost: 'free' })).toThrow(ValidationError)
    expect(() => parseActionRequest({ action: 'x', params: [1] })).toThrow(ValidationError)
  })
})

describe('crypto helpers', () => {
  it('canonical JSON is key-order independent', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: [3, { f: 4, e: 5 }] } })).toBe(canonicalJson({ a: { c: [3, { e: 5, f: 4 }], d: 2 }, b: 1 }))
  })

  it('payload hash binds agent, action, amount, scopes and params', () => {
    const base = { agentId: 'x', action: 'pay', amountCents: 45_000, scopes: ['b', 'a'], params: { to: 'acme' } }
    const h = payloadHash(base)
    expect(payloadHash({ ...base, scopes: ['a', 'b'] })).toBe(h)
    expect(payloadHash({ ...base, amountCents: 45_001 })).not.toBe(h)
    expect(payloadHash({ ...base, params: { to: 'mallory' } })).not.toBe(h)
    expect(payloadHash({ ...base, agentId: 'y' })).not.toBe(h)
    expect(payloadHash({ ...base, action: 'pay2' })).not.toBe(h)
  })

  it('secrets are typed, high-entropy and stored only as hashes', () => {
    const s = generateSecret('agent')
    expect(secretKind(s.secret)).toBe('agent')
    expect(secretKind('aeg_own_short')).toBeNull()
    expect(s.hash).toBe(sha256Hex(s.secret))
    expect(s.hash).not.toContain(s.secret)
    expect(generateSecret('agent').secret).not.toBe(s.secret)
  })
})
