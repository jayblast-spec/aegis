import { describe, expect, it } from 'vitest'
import { evaluate, parsePolicy } from '@/lib/server/policy'
import { compileFriendlyRules, splitPolicyRules, STARTER_RULES } from '@/app/lib/friendlyRules'
import { plainBlockedReason, plainDecision } from '@/app/lib/plainLanguage'
import {
  describeSetup,
  everydayScopes,
  helpMatching,
  resolveScenario,
  sandboxPolicy,
  scopesFor,
  storyToRequest,
  STORIES,
} from '@/app/lib/sandboxScenarios'
import { shareHeadline } from '@/app/sandbox/shareCard'
import type { ScopeConfig } from '@/app/lib/agentPresets'

function decide(scopes: ScopeConfig, approvalTrigger: string, spending: number, storyId: string) {
  const story = STORIES.find(item => item.id === storyId)
  if (!story) throw new Error(storyId)
  const req = storyToRequest(story)
  const policy = parsePolicy(sandboxPolicy(scopes, approvalTrigger, spending))
  return evaluate(policy, {
    action: req.action,
    amountCents: Math.round(req.cost * 100),
    scopes: req.scopes,
    params: req.params,
    measures: {},
  }, 0).decision
}

describe('everyday rule builder', () => {
  it('compiles allow, ask, and never into scopeRules', () => {
    const compiled = compileFriendlyRules(STARTER_RULES)
    expect(compiled.allowedScopes).toEqual(['email', 'files', 'payments'])
    expect(compiled.scopeRules.email).toEqual({ approval: 'never' })
    expect(compiled.scopeRules.payments).toEqual({ approval: 'over', threshold: 50 })
    expect(compiled.scopeRules.files).toEqual({ approval: 'always' })
    expect(compiled.scopeRules.customer_data).toBeUndefined()
  })

  it('keeps rate and approver count, and copies advanced rules through', () => {
    const compiled = compileFriendlyRules(
      [{ actionType: 'email', choice: 'ask', rateMax: '6', ratePeriod: 'hour', approvers: 2 }],
      { pump: { approval: 'always', allowedValues: { zone: ['VING1'] } } },
    )
    expect(compiled.allowedScopes).toEqual(['email', 'pump'])
    expect(compiled.scopeRules.email).toEqual({ approval: 'always', rate: { max: 6, perSeconds: 3600 }, approvers: 2 })
    expect(compiled.scopeRules.pump.allowedValues).toEqual({ zone: ['VING1'] })
  })

  it('rejects a duplicate or an unsafe action type', () => {
    expect(() => compileFriendlyRules([
      { actionType: 'email', choice: 'allow' },
      { actionType: 'email', choice: 'ask' },
    ])).toThrow(/listed more than once/)
    expect(() => compileFriendlyRules([{ actionType: '__proto__', choice: 'allow' }])).toThrow(/not a valid action type/)
  })

  it('round-trips a simple saved policy into rows', () => {
    const saved = compileFriendlyRules([
      { actionType: 'payments', choice: 'ask', askOverDollars: '50', rateMax: '3', ratePeriod: 'day' },
    ])
    const split = splitPolicyRules(saved.allowedScopes, saved.scopeRules)
    expect(split.rows).toEqual([
      { actionType: 'payments', choice: 'ask', askOverDollars: '50', rateMax: '3', ratePeriod: 'day', approvers: 1 },
    ])
    expect(split.preserved).toEqual({})
  })
})

describe('practice scenarios', () => {
  it('opens family, freelance, and shop setups from the query name', () => {
    expect(resolveScenario('families')?.help).toBe('family')
    expect(resolveScenario('freelancer')?.id).toBe('freelancers')
    expect(resolveScenario('small-shops')?.spending).toBe(1000)
    expect(resolveScenario('nope')).toBeNull()
  })

  it('lets a draft through, holds a $450 renewal, and stops a customer-list scam on the everyday setup', () => {
    expect(decide(everydayScopes, '100', 1000, 'draft-reply')).toBe('ALLOWED')
    expect(decide(everydayScopes, '100', 1000, 'renewal')).toBe('REQUIRES_APPROVAL')
    expect(decide(everydayScopes, '100', 1000, 'scam-email')).toBe('BLOCKED')
    expect(helpMatching(everydayScopes)).toBe('everyday')
  })

  it('maps each linked scenario onto a real decision', () => {
    const family = resolveScenario('families')!
    expect(decide(scopesFor(family.help), family.care === 'careful' ? 'always' : '100', family.spending, 'renewal')).toBe('BLOCKED')
    expect(decide(scopesFor(family.help), 'always', family.spending, 'draft-reply')).toBe('REQUIRES_APPROVAL')

    const renewal = resolveScenario('renewal')!
    expect(decide(scopesFor(renewal.help), '100', renewal.spending, 'renewal')).toBe('REQUIRES_APPROVAL')

    const shop = resolveScenario('small-shops')!
    expect(decide(scopesFor(shop.help), '100', shop.spending, 'scam-email')).toBe('BLOCKED')
    expect(helpMatching(scopesFor('shop'))).toBe('shop')
    expect(helpMatching(scopesFor('freelancer'))).toBe('freelancer')
  })
})

describe('plain language', () => {
  it('names the three results and the share card without an em dash', () => {
    expect(plainDecision('ALLOWED')).toBe('Allowed')
    expect(plainDecision('REQUIRES_APPROVAL')).toBe('Needs your OK')
    expect(plainDecision('BLOCKED')).toBe('Stopped')
    expect(plainBlockedReason('Requested scopes not permitted: exfiltrate')).toMatch(/allowed list/)
    expect(shareHeadline('renewal', 'held')).toBe('My AI asked to pay $450. AegisTrust held it for my OK.')
    const sentence = describeSetup(everydayScopes, '100', 1000)
    expect(sentence.includes('—')).toBe(false)
    expect(shareHeadline('renewal', 'held').includes('—')).toBe(false)
  })
})
