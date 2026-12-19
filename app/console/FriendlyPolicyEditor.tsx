'use client'

import { useState } from 'react'
import type { AgentView, ScopeRule } from '@/lib/aegisSDK'
import {
  SUGGESTED_ACTION_TYPES,
  STARTER_RULES,
  compileFriendlyRules,
  splitPolicyRules,
  type FriendlyRuleInput,
  type RuleChoice,
} from '../lib/friendlyRules'

type Row = FriendlyRuleInput & { key: string }

const CHOICES: { id: RuleChoice; label: string; hint: string }[] = [
  { id: 'allow', label: 'Allow', hint: 'It can go ahead inside the spending limits.' },
  { id: 'ask', label: 'Ask me first', hint: 'It waits for a person. Leave the amount blank to ask every time.' },
  { id: 'never', label: 'Never', hint: 'This job is left off the list, so a request that includes it is stopped.' },
]

function rowsFromPolicy(agent: AgentView): { rows: Row[]; preserved: Record<string, ScopeRule> } {
  const policy = agent.policy
  const split = splitPolicyRules(policy?.allowedScopes ?? [], policy?.scopeRules ?? {})
  return {
    rows: split.rows.map((row, index) => ({ ...row, key: `${row.actionType}-${index}` })),
    preserved: split.preserved,
  }
}

export function FriendlyPolicyEditor({
  agent,
  busy,
  onSave,
}: {
  agent: AgentView
  busy: boolean
  onSave: (policy: {
    perActionCap?: number
    windowCap?: number
    windowSeconds: number
    approvalThreshold: number | null
    alwaysRequireApproval: boolean
    allowedScopes: string[]
    scopeRules: Record<string, ScopeRule>
  }) => void
}) {
  const policy = agent.policy
  const initial = rowsFromPolicy(agent)
  const [perAction, setPerAction] = useState(policy?.perActionCap == null ? '' : String(policy.perActionCap))
  const [windowCap, setWindowCap] = useState(policy?.windowCap == null ? '' : String(policy.windowCap))
  const [windowHours, setWindowHours] = useState(String(policy ? policy.windowSeconds / 3600 : 24))
  const [threshold, setThreshold] = useState(policy?.approvalThreshold === null || policy?.approvalThreshold === undefined ? '' : String(policy.approvalThreshold))
  const [always, setAlways] = useState(policy?.alwaysRequireApproval ?? false)
  const [rows, setRows] = useState<Row[]>(initial.rows)
  const [preserved, setPreserved] = useState(initial.preserved)
  const [error, setError] = useState<string | null>(null)

  function update(key: string, patch: Partial<Row>) {
    setRows(current => current.map(row => (row.key === key ? { ...row, ...patch } : row)))
  }

  function addRow() {
    const used = new Set(rows.map(row => row.actionType))
    const suggestion = SUGGESTED_ACTION_TYPES.find(item => !used.has(item.id))
    setRows(current => [
      ...current,
      {
        key: `new-${Date.now()}`,
        actionType: suggestion?.id ?? '',
        choice: 'ask',
        askOverDollars: '',
        rateMax: '',
        ratePeriod: 'day',
        approvers: 1,
      },
    ])
  }

  return (
    <form
      className="space-y-5 border-t border-hairline pt-4"
      onSubmit={event => {
        event.preventDefault()
        if (perAction.trim() === '' && windowCap.trim() !== '') {
          setError('Set a limit for one action before you set a limit for the whole window.')
          return
        }
        let compiled: { allowedScopes: string[]; scopeRules: Record<string, ScopeRule> }
        try {
          compiled = compileFriendlyRules(rows, preserved)
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Those rules could not be saved.')
          return
        }
        if (compiled.allowedScopes.length === 0 && perAction.trim() === '') {
          setError('Add at least one job you Allow or Ask about, or set a spending cap. A saved policy has to allow something concrete.')
          return
        }
        setError(null)
        onSave({
          perActionCap: perAction.trim() === '' ? undefined : Number(perAction),
          windowCap: windowCap.trim() === '' ? undefined : Number(windowCap),
          windowSeconds: Math.round(Number(windowHours) * 3600),
          approvalThreshold: threshold.trim() === '' ? null : Number(threshold),
          alwaysRequireApproval: always,
          allowedScopes: compiled.allowedScopes,
          scopeRules: compiled.scopeRules,
        })
      }}
    >
      <p className="text-sm leading-relaxed text-ink-mute">
        Allow means it can go ahead inside the spending limits. Ask me first holds it for a person. Never leaves it off the list. Anything you do not list is stopped. Jobs with extra limits, such as a zone or a measured cap, stay as they are until you edit them in For Developers.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm text-ink-2">
          <span className="block">Most one action can spend ($, blank means no spending)</span>
          <input type="number" min={0} step="0.01" value={perAction} onChange={event => setPerAction(event.target.value)} className="field min-h-11" />
        </label>
        <label className="space-y-1.5 text-sm text-ink-2">
          <span className="block">Most it can spend in this window ($)</span>
          <input type="number" min={0} step="0.01" value={windowCap} onChange={event => setWindowCap(event.target.value)} className="field min-h-11" />
        </label>
        <label className="space-y-1.5 text-sm text-ink-2">
          <span className="block">Window length in hours (24 is a day)</span>
          <input type="number" min={0.02} max={720} step="0.01" value={windowHours} onChange={event => setWindowHours(event.target.value)} className="field min-h-11" />
        </label>
        <label className="space-y-1.5 text-sm text-ink-2">
          <span className="block">Ask me when any job without its own rule costs more than ($)</span>
          <input type="number" min={0} step="0.01" value={threshold} onChange={event => setThreshold(event.target.value)} className="field min-h-11" />
        </label>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm text-ink-2">
        <input type="checkbox" checked={always} onChange={event => setAlways(event.target.checked)} className="h-5 w-5 accent-[#047857]" />
        Ask me before every action that does not have its own rule
      </label>

      {Object.keys(preserved).length > 0 && (
        <ul className="space-y-2">
          {Object.keys(preserved).map(name => (
            <li key={name} className="flex flex-col gap-2 rounded-md border border-hairline px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-2"><span className="font-medium text-ink">{name}</span> has extra limits. For Developers can edit them. Saving here keeps them.</p>
              <button type="button" className="btn btn-secondary min-h-11" onClick={() => setPreserved(current => {
                const next = { ...current }
                delete next[name]
                return next
              })}>Stop this action type</button>
            </li>
          ))}
        </ul>
      )}

      <ul className="space-y-3">
        {rows.map(row => {
          const known = SUGGESTED_ACTION_TYPES.some(item => item.id === row.actionType)
          return (
            <li key={row.key} className="space-y-3 rounded-md border border-hairline p-4">
              <label className="block space-y-1.5 text-sm text-ink-2">
                <span>Action type</span>
                <select
                  value={known ? row.actionType : '__custom'}
                  onChange={event => update(row.key, { actionType: event.target.value === '__custom' ? '' : event.target.value })}
                  className="field min-h-11"
                >
                  {SUGGESTED_ACTION_TYPES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                  <option value="__custom">Other</option>
                </select>
              </label>
              {!known && (
                <label className="block space-y-1.5 text-sm text-ink-2">
                  <span>Name this action type</span>
                  <input value={row.actionType} onChange={event => update(row.key, { actionType: event.target.value })} placeholder="invoices" className="field min-h-11" />
                </label>
              )}
              <fieldset className="space-y-2">
                <legend className="text-sm text-ink-2">What should happen?</legend>
                {CHOICES.map(choice => (
                  <label key={choice.id} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2 ${row.choice === choice.id ? 'border-brand-text bg-brand-tint' : 'border-hairline'}`}>
                    <input
                      type="radio"
                      name={`choice-${row.key}`}
                      checked={row.choice === choice.id}
                      onChange={() => update(row.key, { choice: choice.id })}
                      className="mt-1 h-4 w-4 accent-[#047857]"
                    />
                    <span>
                      <span className="block text-sm font-medium text-ink">{choice.label}</span>
                      <span className="block text-sm text-ink-mute">{choice.hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              {row.choice === 'ask' && (
                <label className="block space-y-1.5 text-sm text-ink-2">
                  <span>Ask when it costs more than $ (blank means always ask)</span>
                  <input type="number" min={0} step="0.01" value={row.askOverDollars ?? ''} onChange={event => update(row.key, { askOverDollars: event.target.value })} className="field min-h-11" />
                </label>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm text-ink-2">
                  <span className="block">At most this many times (optional)</span>
                  <input type="number" min={1} step={1} value={row.rateMax ?? ''} onChange={event => update(row.key, { rateMax: event.target.value })} className="field min-h-11" />
                </label>
                <label className="space-y-1.5 text-sm text-ink-2">
                  <span className="block">Per</span>
                  <select value={row.ratePeriod ?? 'day'} onChange={event => update(row.key, { ratePeriod: event.target.value === 'hour' ? 'hour' : 'day' })} className="field min-h-11">
                    <option value="hour">Hour</option>
                    <option value="day">Day</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1.5 text-sm text-ink-2">
                <span>How many different people must say yes? You count as one. Add people first if you need more than one.</span>
                <select value={String(row.approvers ?? 1)} onChange={event => update(row.key, { approvers: Number(event.target.value) })} className="field min-h-11">
                  {[1, 2, 3, 4, 5].map(count => <option key={count} value={count}>{count}</option>)}
                </select>
              </label>
              <button type="button" className="btn btn-secondary min-h-11" onClick={() => setRows(current => current.filter(item => item.key !== row.key))}>Remove</button>
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn btn-secondary min-h-11" onClick={addRow}>Add a rule</button>
        <button
          type="button"
          className="btn btn-secondary min-h-11"
          onClick={() => setRows(STARTER_RULES.map((row, index) => ({ ...row, key: `starter-${index}` })))}
        >
          Use a simple starting set
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <button disabled={busy} className="btn btn-primary min-h-11">Save my rules</button>
    </form>
  )
}
