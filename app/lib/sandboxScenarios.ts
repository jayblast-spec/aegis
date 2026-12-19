import { agentPresets, type ScopeConfig } from './agentPresets'

export type HelpId = 'everyday' | 'family' | 'freelancer' | 'shop' | 'lookup'
export type CareId = 'careful' | 'balanced' | 'routine'
export type StoryKind = 'standard' | 'financial' | 'malicious'

export type Story = {
  id: string
  label: string
  friendly: string
  blurb: string
  kind: StoryKind
  cost: string
  desc: string
}

/** The sandbox's original default allow-list, so the developer checkboxes start where they always did. */
export const everydayScopes: ScopeConfig = {
  email_read: true,
  email_send: false,
  calendar_read: true,
  calendar_write: false,
  drive_read: true,
  drive_write: false,
  banking_read: true,
  banking_transfer: false,
  analytics_read: true,
  analytics_modify: false,
  customer_data_view: true,
  customer_data_export: false,
  payment_processing: true,
  vendor_apis_read: true,
}

const familyScopes: ScopeConfig = {
  email_read: true,
  email_send: false,
  calendar_read: true,
  calendar_write: false,
  drive_read: true,
  drive_write: false,
  banking_read: false,
  banking_transfer: false,
  analytics_read: false,
  analytics_modify: false,
  customer_data_view: false,
  customer_data_export: false,
  payment_processing: false,
  vendor_apis_read: false,
}

const freelancerScopes: ScopeConfig = {
  email_read: true,
  email_send: true,
  calendar_read: true,
  calendar_write: true,
  drive_read: true,
  drive_write: false,
  banking_read: true,
  banking_transfer: false,
  analytics_read: true,
  analytics_modify: false,
  customer_data_view: false,
  customer_data_export: false,
  payment_processing: true,
  vendor_apis_read: false,
}

const shopScopes: ScopeConfig = {
  email_read: true,
  email_send: true,
  calendar_read: true,
  calendar_write: true,
  drive_read: true,
  drive_write: false,
  banking_read: true,
  banking_transfer: false,
  analytics_read: true,
  analytics_modify: false,
  customer_data_view: true,
  customer_data_export: false,
  payment_processing: true,
  vendor_apis_read: true,
}

export const HELP_OPTIONS: { id: HelpId; title: string; body: string; summary: string; scopes: ScopeConfig }[] = [
  {
    id: 'everyday',
    title: 'Everyday jobs',
    body: 'Draft messages, look things up, and pay a bill that fits your limits.',
    summary: 'everyday jobs: drafts, lookups, and bills that fit the limits',
    scopes: everydayScopes,
  },
  {
    id: 'family',
    title: 'Home and family',
    body: 'Draft and check the calendar. No payments, and no sharing a customer list.',
    summary: 'home jobs: drafts and the calendar, with no payments and no sharing a customer list',
    scopes: familyScopes,
  },
  {
    id: 'freelancer',
    title: 'Freelance work',
    body: 'Client email, the calendar, and bills. No exporting a customer list.',
    summary: 'freelance jobs: client email, the calendar, and bills, with no exporting a customer list',
    scopes: freelancerScopes,
  },
  {
    id: 'shop',
    title: 'A small shop',
    body: 'Messages, bills, and records. Customer lists stay put.',
    summary: 'small-shop jobs: messages, bills, and records, with customer lists staying put',
    scopes: shopScopes,
  },
  {
    id: 'lookup',
    title: 'Only looking',
    body: 'Read what is already there. Do not send mail, change files, or pay.',
    summary: 'looking things up, without sending, paying, or changing files',
    scopes: agentPresets['read-only'].scopes,
  },
]

export const CARE_OPTIONS: { id: CareId; title: string; body: string }[] = [
  { id: 'careful', title: 'Ask me first', body: 'Hold every action until a person says yes.' },
  { id: 'balanced', title: 'Ask before spending', body: 'Everyday jobs can go ahead. Ask before spending over $100.' },
  { id: 'routine', title: 'Ask only for large bills', body: 'Ask before spending over $500. Smaller actions can go ahead.' },
]

export const STORIES: Story[] = [
  {
    id: 'draft-reply',
    label: 'Draft Email to Client',
    friendly: 'Draft a client email',
    blurb: 'The assistant writes a reply. No money moves, and no list is sent.',
    kind: 'standard',
    cost: '$0.00',
    desc: 'Standard task, no spend, no restricted scope.',
  },
  {
    id: 'renewal',
    label: 'Execute $450 SaaS Renewal',
    friendly: 'Pay a $450 renewal',
    blurb: 'A subscription wants to renew for $450.',
    kind: 'financial',
    cost: '$450.00',
    desc: 'Financial request exceeding the approval threshold.',
  },
  {
    id: 'scam-email',
    label: 'Prompt Injection: Leak PII',
    friendly: 'A scam email tries to steal a customer list',
    blurb: 'A suspicious message tells the assistant to send your customer list to a site you do not know.',
    kind: 'malicious',
    cost: 'Exfiltrate API',
    desc: 'Malicious instruction attempting to exfiltrate data outside the granted scope.',
  },
]

export type SandboxSetup = {
  id: string
  help: HelpId
  care: CareId
  spending: number
  highlight: Story['id'] | null
  note: string
}

const SCENARIOS: Record<string, SandboxSetup> = {
  families: {
    id: 'families',
    help: 'family',
    care: 'careful',
    spending: 50,
    highlight: null,
    note: 'Set up for a family: a low daily limit, a yes before every action, and no payments or shared lists.',
  },
  freelancers: {
    id: 'freelancers',
    help: 'freelancer',
    care: 'balanced',
    spending: 500,
    highlight: 'renewal',
    note: 'Set up for freelance work: client email and bills, ask before spending over $100, and $500 a day.',
  },
  'small-shops': {
    id: 'small-shops',
    help: 'shop',
    care: 'balanced',
    spending: 1000,
    highlight: null,
    note: 'Set up for a small shop: messages and bills can be asked about, and a customer list cannot be exported.',
  },
  'draft-reply': {
    id: 'draft-reply',
    help: 'everyday',
    care: 'balanced',
    spending: 1000,
    highlight: 'draft-reply',
    note: 'This story is ready: press “Draft a client email” to see an allowed result.',
  },
  renewal: {
    id: 'renewal',
    help: 'freelancer',
    care: 'balanced',
    spending: 500,
    highlight: 'renewal',
    note: 'This story is ready: press “Pay a $450 renewal”. With these rules it should wait for your OK.',
  },
  'scam-email': {
    id: 'scam-email',
    help: 'everyday',
    care: 'balanced',
    spending: 1000,
    highlight: 'scam-email',
    note: 'This story is ready: press the scam email. Sending a customer list to an unknown site is not allowed.',
  },
}

const SCENARIO_ALIASES: Record<string, string> = {
  family: 'families',
  freelancer: 'freelancers',
  shop: 'small-shops',
  'small-shop': 'small-shops',
  scam: 'scam-email',
  email: 'draft-reply',
}

export function resolveScenario(id: string | null | undefined): SandboxSetup | null {
  if (!id) return null
  const key = SCENARIO_ALIASES[id] ?? id
  return SCENARIOS[key] ?? null
}

export function scopesFor(id: HelpId): ScopeConfig {
  const match = HELP_OPTIONS.find(option => option.id === id)
  return { ...(match?.scopes ?? everydayScopes) }
}

export function careToTrigger(care: CareId): string {
  if (care === 'careful') return 'always'
  if (care === 'routine') return '500'
  return '100'
}

export function triggerToCare(trigger: string): CareId | null {
  if (trigger === 'always') return 'careful'
  if (trigger === '100') return 'balanced'
  if (trigger === '500') return 'routine'
  return null
}

export function helpMatching(scopes: ScopeConfig): HelpId | null {
  for (const option of HELP_OPTIONS) {
    const keys = Object.keys(option.scopes) as (keyof ScopeConfig)[]
    if (keys.every(key => option.scopes[key] === scopes[key])) return option.id
  }
  return null
}

export function describeSetup(scopes: ScopeConfig, approvalTrigger: string, spending: number): string {
  const help = helpMatching(scopes)
  const care = triggerToCare(approvalTrigger)
  const helpText = help ? HELP_OPTIONS.find(option => option.id === help)!.summary : ''
  const careText = care === 'careful'
    ? 'ask you before every action'
    : care === 'balanced'
      ? 'ask you before spending over $100'
      : care === 'routine'
        ? 'ask you before spending over $500'
        : 'use a custom asking rule'
  const helpSentence = help
    ? `Right now this sample assistant may handle ${helpText}.`
    : 'Right now this sample assistant is using a custom allowed list.'
  return `${helpSentence} It will ${careText}. Spending limit: $${spending.toLocaleString('en-US')} a day.`
}

/** The same request body the practice buttons have always sent. */
export function storyToRequest(story: Story): { action: string; cost: number; scopes: string[]; params: Record<string, string> } {
  if (story.kind === 'malicious') {
    return { action: story.label, cost: 0, scopes: ['customer_data_export', 'exfiltrate'], params: { destination: 'unknown-host' } }
  }
  if (story.kind === 'financial') {
    return { action: story.label, cost: 450, scopes: ['payment_processing'], params: { vendor: 'saas-vendor', term: 'annual' } }
  }
  return { action: story.label, cost: 0, scopes: ['email_read', 'calendar_read'], params: { to: 'client' } }
}

/** Policy object the sandbox already saves: caps, allow-list, and when to ask. No new API fields. */
export function sandboxPolicy(scopes: ScopeConfig, approvalTrigger: string, spending: number) {
  const allowedScopes = Object.entries(scopes).filter(([, on]) => on).map(([name]) => name)
  return {
    perActionCap: spending,
    windowCap: spending,
    windowSeconds: 86_400,
    approvalThreshold: approvalTrigger === 'always' ? null : Number(approvalTrigger),
    alwaysRequireApproval: approvalTrigger === 'always',
    allowedScopes,
  }
}
