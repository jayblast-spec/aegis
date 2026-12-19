import type { ScopeRule } from '@/lib/aegisSDK'

export type RuleChoice = 'allow' | 'ask' | 'never'

/** One row in the everyday rule form. It compiles to the same scopeRules the API already stores. */
export type FriendlyRuleInput = {
  actionType: string
  choice: RuleChoice
  /** Dollars. Blank means ask every time, when choice is ask. */
  askOverDollars?: string
  rateMax?: string
  ratePeriod?: 'hour' | 'day'
  approvers?: number
}

const SCOPE_RE = /^[A-Za-z0-9_.:-]{1,64}$/
const RESERVED = new Set(['__proto__', 'constructor', 'prototype'])

export const SUGGESTED_ACTION_TYPES: { id: string; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'email', label: 'Email' },
  { id: 'payments', label: 'Payments' },
  { id: 'files', label: 'Files' },
  { id: 'customer_data', label: 'Customer list' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'public_alert', label: 'Public message' },
]

export const STARTER_RULES: FriendlyRuleInput[] = [
  { actionType: 'email', choice: 'allow', approvers: 1 },
  { actionType: 'payments', choice: 'ask', askOverDollars: '50', approvers: 1 },
  { actionType: 'files', choice: 'ask', approvers: 1 },
  { actionType: 'customer_data', choice: 'never', approvers: 1 },
]

function cleanName(value: string): string {
  return value.trim()
}

function assertName(name: string) {
  if (!SCOPE_RE.test(name) || RESERVED.has(name)) {
    throw new Error(`"${name || 'Blank'}" is not a valid action type. Use letters, numbers, dots, or dashes.`)
  }
}

/** Rules the simple form cannot edit without dropping a measured limit, an allowed list, or an unusual rate. */
export function isAdvancedRule(rule: ScopeRule | undefined): boolean {
  if (!rule) return false
  if (rule.allowedValues || rule.maxPerAction || rule.allowedActions || rule.measure) return true
  if (rule.rate && rule.rate.perSeconds !== 3600 && rule.rate.perSeconds !== 86400) return true
  return false
}

export function splitPolicyRules(allowedScopes: string[], scopeRules: Record<string, ScopeRule>): {
  rows: FriendlyRuleInput[]
  preserved: Record<string, ScopeRule>
} {
  const preserved: Record<string, ScopeRule> = {}
  const rows: FriendlyRuleInput[] = []
  const names = [...new Set([...allowedScopes, ...Object.keys(scopeRules)])].sort((a, b) => a.localeCompare(b))
  for (const name of names) {
    const rule = scopeRules[name]
    const allowed = allowedScopes.includes(name)
    if (!allowed) continue
    if (isAdvancedRule(rule)) {
      preserved[name] = rule
      continue
    }
    let choice: RuleChoice = 'allow'
    let askOverDollars = ''
    if (rule?.approval === 'always') choice = 'ask'
    else if (rule?.approval === 'over' && rule.threshold !== undefined) {
      choice = 'ask'
      askOverDollars = String(rule.threshold)
    }
    const perSeconds = rule?.rate?.perSeconds
    rows.push({
      actionType: name,
      choice,
      askOverDollars,
      rateMax: rule?.rate ? String(rule.rate.max) : '',
      ratePeriod: perSeconds === 3600 ? 'hour' : 'day',
      approvers: rule?.approvers && rule.approvers > 1 ? rule.approvers : 1,
    })
  }
  return { rows, preserved }
}

/**
 * Allow, ask, and never become allowedScopes + scopeRules.
 * Never omits the action type, which is how the API stops it.
 * `preserved` rules are copied through so a simple save does not drop zones or measured limits.
 */
export function compileFriendlyRules(rows: FriendlyRuleInput[], preserved: Record<string, ScopeRule> = {}): {
  allowedScopes: string[]
  scopeRules: Record<string, ScopeRule>
} {
  const allowedScopes: string[] = []
  const scopeRules: Record<string, ScopeRule> = {}
  const seen = new Set<string>()

  for (const [name, rule] of Object.entries(preserved)) {
    assertName(name)
    seen.add(name)
    allowedScopes.push(name)
    scopeRules[name] = { ...rule }
  }

  for (const row of rows) {
    const name = cleanName(row.actionType)
    assertName(name)
    if (seen.has(name)) throw new Error(`"${name}" is listed more than once. Keep one rule per action type.`)
    seen.add(name)
    if (row.choice === 'never') continue

    const rule: ScopeRule = {}
    if (row.choice === 'allow') {
      rule.approval = 'never'
    } else {
      const raw = (row.askOverDollars ?? '').trim()
      if (raw === '') rule.approval = 'always'
      else {
        const amount = Number(raw)
        if (!Number.isFinite(amount) || amount < 0) {
          throw new Error(`The amount for "${name}" must be a number, or left blank to always ask.`)
        }
        rule.approval = 'over'
        rule.threshold = amount
      }
    }

    const rateRaw = (row.rateMax ?? '').trim()
    if (rateRaw !== '') {
      const max = Number(rateRaw)
      if (!Number.isInteger(max) || max < 1 || max > 1_000_000) {
        throw new Error(`The limit for "${name}" must be a whole number of times.`)
      }
      rule.rate = { max, perSeconds: row.ratePeriod === 'hour' ? 3600 : 86_400 }
    }

    const approvers = row.approvers ?? 1
    if (!Number.isInteger(approvers) || approvers < 1 || approvers > 5) {
      throw new Error(`"${name}" needs between 1 and 5 people to say yes.`)
    }
    if (approvers > 1) rule.approvers = approvers

    allowedScopes.push(name)
    scopeRules[name] = rule
  }

  allowedScopes.sort((a, b) => a.localeCompare(b))
  return { allowedScopes, scopeRules }
}
