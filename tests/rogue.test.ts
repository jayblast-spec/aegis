// Adversarial tests: a rogue agent holds a valid agent key and tries to get
// past its owner's rules. Every case must fail closed.

import { describe, expect, it } from 'vitest'
import { evaluate, parseActionRequest, parsePolicy, ValidationError } from '@/lib/server/policy'

const flood = parsePolicy({
  allowedScopes: ['pump', 'read'],
  scopeRules: {
    pump: { approval: 'always', allowedValues: { zone: ['VING1'] }, allowedActions: ['start_pump', 'stop_pump'] },
    read: { approval: 'never', allowedActions: ['read_gauge'] },
  },
})
const run = (body: Record<string, unknown>) => evaluate(flood, parseActionRequest({ action: 'x', ...body }), 0)

describe('mislabelling: a dangerous action dressed up as a harmless type', () => {
  it('blocks an action name that is not allowed under the declared type', () => {
    expect(run({ action: 'start_pump', scopes: ['read'] })).toMatchObject({ decision: 'BLOCKED', rule: 'action' })
    expect(run({ action: 'read_gauge', scopes: ['read'] }).decision).toBe('ALLOWED')
  })

  it('needs every declared type to allow the action name', () => {
    expect(run({ action: 'read_gauge', scopes: ['read', 'pump'], params: { zone: 'VING1' } })).toMatchObject({ decision: 'BLOCKED', rule: 'action' })
  })
})

describe('value tricks against allowed values', () => {
  const pump = (zone: unknown) => run({ action: 'start_pump', scopes: ['pump'], params: { zone } })
  it('blocks near-misses, type confusion and smuggled structures', () => {
    for (const z of ['ving1', 'VING1 ', 'VІNG1' /* Cyrillic I */, ['VING1'], { $in: ['VING1'] }, true, 1]) {
      expect(pump(z)).toMatchObject({ decision: 'BLOCKED', rule: 'params' })
    }
    expect(pump('VING1').decision).toBe('REQUIRES_APPROVAL')
  })
})

describe('reserved names cannot erase or smuggle rules', () => {
  it('rejects __proto__ / constructor / prototype as type, param or measure names', () => {
    for (const bad of ['__proto__', 'constructor', 'prototype']) {
      expect(() => parsePolicy({ allowedScopes: [bad], scopeRules: {} })).toThrow(ValidationError)
      expect(() => parsePolicy(JSON.parse(`{"allowedScopes":["pump"],"scopeRules":{"pump":{"allowedValues":{"${bad}":["a"]}}}}`))).toThrow(ValidationError)
      expect(() => parsePolicy(JSON.parse(`{"allowedScopes":["pump"],"scopeRules":{"pump":{"maxPerAction":{"${bad}":1}}}}`))).toThrow(ValidationError)
      expect(() => parseActionRequest(JSON.parse(`{"action":"a","scopes":["pump"],"measures":{"${bad}":1}}`))).toThrow(ValidationError)
    }
  })
})

describe('typos never silently weaken a policy', () => {
  it('rejects unknown policy fields and unknown rule fields', () => {
    expect(() => parsePolicy({ allowedScopes: ['pump'], alwaysRequireApprovel: true })).toThrow(ValidationError)
    expect(() => parsePolicy({ allowedScopes: ['pump'], scopeRules: { pump: { aproval: 'always' } } })).toThrow(ValidationError)
    expect(() => parsePolicy({ allowedScopes: ['pump'], scopeRules: { pump: { rate: { max: 1, perSecond: 60 } } } })).toThrow(ValidationError)
  })
})

describe('no free pass without declaring a type', () => {
  it('blocks a money-free agent that declares no action type', () => {
    expect(run({ action: 'start_pump' })).toMatchObject({ decision: 'BLOCKED', rule: 'scope' })
  })
})

describe('no spending through the back door', () => {
  it('blocks any cost for an agent without a spending cap, even a cent', () => {
    expect(run({ action: 'read_gauge', scopes: ['read'], cost: 0.01 })).toMatchObject({ decision: 'BLOCKED', rule: 'spend' })
  })
})
