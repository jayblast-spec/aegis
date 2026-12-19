'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { LayoutDashboard } from 'lucide-react'
import { PageShell, Eyebrow } from '../components/PageShell'
import { AegisError, AegisOwner, type AgentView, type ApproverView, type DecisionLogEntry, type PendingAction, type ScopeRule } from '@/lib/aegisSDK'
import { DecisionTable } from '../components/DecisionTable'
import { CONNECT_APPS, safeStartUrl } from '../lib/connectApps'
import { FriendlyPolicyEditor } from './FriendlyPolicyEditor'
import { downloadSignInKey } from '../lib/downloadKey'
import { HardStopCard } from './HardStopCard'

const OWNER_KEY_STORAGE = 'aegis.ownerKey'
const panel = 'card p-5 sm:p-6'
const sectionTitle = 'text-heading-lg text-ink'
const statusPill = 'rounded-xs border px-2 py-0.5 font-mono text-[11px]'

function readStoredKey(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY_STORAGE)
  } catch {
    return null
  }
}
function storeKey(key: string | null) {
  try {
    if (key) window.localStorage.setItem(OWNER_KEY_STORAGE, key)
    else window.localStorage.removeItem(OWNER_KEY_STORAGE)
  } catch {
    /* storage unavailable: key lives for this tab only */
  }
}

export default function ConsolePage() {
  const [ownerKey, setOwnerKey] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [label, setLabel] = useState('')
  const [pasteKey, setPasteKey] = useState('')
  const [revealedOwnerKey, setRevealedOwnerKey] = useState<string | null>(null)
  const [agents, setAgents] = useState<AgentView[]>([])
  const [pending, setPending] = useState<PendingAction[]>([])
  const [log, setLog] = useState<DecisionLogEntry[]>([])
  const [newAgentName, setNewAgentName] = useState('')
  const [revealedAgentKey, setRevealedAgentKey] = useState<{ name: string; key: string } | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null)
  const [busy, setBusy] = useState(false)
  const [people, setPeople] = useState<ApproverView[]>([])
  const [newPersonName, setNewPersonName] = useState('')
  const [revealedApproverKey, setRevealedApproverKey] = useState<{ name: string; key: string } | null>(null)

  useEffect(() => {
    setOwnerKey(readStoredKey())
    setReady(true)
  }, [])

  const owner = ownerKey ? new AegisOwner(ownerKey) : null
  // An approver key opens only the approval queue; every owner-only call would be refused by the server anyway.
  const isApprover = !!ownerKey && ownerKey.startsWith('aeg_apr_')

  const refresh = useCallback(async () => {
    if (!ownerKey) return
    const o = new AegisOwner(ownerKey)
    try {
      if (ownerKey.startsWith('aeg_apr_')) {
        setPending(await o.approvals('pending'))
        return
      }
      const [a, p, d, people] = await Promise.all([o.listAgents(), o.approvals('pending'), o.decisions({ limit: 100 }), o.listApprovers()])
      setAgents(a)
      setPending(p)
      setLog(d)
      setPeople(people)
    } catch (err) {
      if (err instanceof AegisError && err.status === 401) {
        setMessage({ text: 'That key is not valid (or the person was removed). Sign in again.', tone: 'err' })
        storeKey(null)
        setOwnerKey(null)
      }
    }
  }, [ownerKey])

  useEffect(() => {
    refresh()
    if (!ownerKey) return
    const t = setInterval(refresh, 4000)
    return () => clearInterval(t)
  }, [ownerKey, refresh])

  async function run(fn: () => Promise<void>, ok?: string) {
    setBusy(true)
    setMessage(null)
    try {
      await fn()
      if (ok) setMessage({ text: ok, tone: 'ok' })
      await refresh()
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Request failed', tone: 'err' })
    } finally {
      setBusy(false)
    }
  }

  const createOwner = () =>
    run(async () => {
      const { ownerKey: key } = await AegisOwner.create(label.trim() || 'AegisTrust owner')
      storeKey(key)
      setRevealedOwnerKey(key)
      setOwnerKey(key)
    }, 'Owner account created.')

  const signIn = () =>
    run(async () => {
      const key = pasteKey.trim()
      if (key.startsWith('aeg_apr_')) await new AegisOwner(key).approvals('pending')
      else await new AegisOwner(key).listAgents()
      storeKey(key)
      setOwnerKey(key)
      setPasteKey('')
    }, 'Signed in.')

  const signOut = () => {
    storeKey(null)
    setOwnerKey(null)
    setAgents([])
    setPending([])
    setLog([])
    setPeople([])
    setRevealedApproverKey(null)
    setRevealedOwnerKey(null)
    setRevealedAgentKey(null)
  }

  if (!ready) return null

  return (
    <PageShell>
      <section className="border-b border-hairline">
        <div className="container-page max-w-6xl py-12 md:py-16">
          <div className="for-everyone">
            <Eyebrow icon={<LayoutDashboard className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />}>My rules</Eyebrow>
            <h1 className="mt-5 text-display-lg text-ink md:text-display-xl">You decide what your AI is allowed to do.</h1>
            <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
              Save rules here when an app connects to AegisTrust, such as FloodOS. You do not need to code. AegisTrust does not control ChatGPT or Gemini on its own. This is an early build and has not been externally audited.
            </p>
          </div>
          <div className="for-developers">
            <Eyebrow icon={<LayoutDashboard className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />}>Owner console</Eyebrow>
            <h1 className="mt-5 text-display-lg text-ink md:text-display-xl">Set limits once. Approve, revoke, audit.</h1>
            <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
              Every agent you register gets its own API key. It must call <code className="rounded-xs bg-canvas-soft px-1 py-0.5 text-[0.9em] text-ink">/api/enforce</code> before acting, and the
              answer is allowed, held for your approval, or blocked. Everything below is read from the server&rsquo;s database, not this browser.
            </p>
          </div>
        </div>
      </section>

      <div className="bg-canvas-soft">
        <div className="container-page max-w-6xl space-y-6 py-10 md:py-12">
          <HardStopCard ownerKey={ownerKey} />

          <div aria-live="polite" className="min-h-[1.5rem]">
            {message && (
              <p className={`rounded-md border px-3 py-2 text-sm ${message.tone === 'ok' ? 'border-emerald-200 bg-brand-tint text-brand-text' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{message.text}</p>
            )}
          </div>

          {!owner ? (
            <section className="grid gap-6 md:grid-cols-2">
              <div className={`${panel} space-y-4`}>
                <h2 className={sectionTitle}><span className="for-everyone">Create a sign-in key</span><span className="for-developers">Create an owner account</span></h2>
                <p className="text-sm text-ink-mute"><span className="for-everyone">You get a sign-in key, shown once. AegisTrust keeps only a scrambled copy, so it cannot show the key again. Download a backup and keep it private.</span><span className="for-developers">You get an owner key, shown once. AegisTrust stores only its SHA-256 hash, so it cannot be recovered. Keep it like a password.</span></p>
                <div className="space-y-1.5">
                  <label className="block text-micro font-medium text-ink-2" htmlFor="owner-label">Label (optional)</label>
                  <input id="owner-label" value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Personal agents" className="field" />
                </div>
                <button type="button" onClick={createOwner} disabled={busy} className="btn btn-primary min-h-11 w-full"><span className="for-everyone">Create a sign-in key</span><span className="for-developers">Create owner account</span></button>
              </div>
              <div className={`${panel} space-y-4`}>
                <h2 className={sectionTitle}><span className="for-everyone">I already have a sign-in key</span><span className="for-developers">Sign in with an owner or approver key</span></h2>
                <div className="space-y-1.5">
                  <label className="block text-micro font-medium text-ink-2" htmlFor="owner-key">Owner key, or an approver key someone gave you</label>
                  <input id="owner-key" value={pasteKey} onChange={e => setPasteKey(e.target.value)} placeholder="aeg_own_… or aeg_apr_…" autoComplete="off" className="field font-mono" />
                </div>
                <button type="button" onClick={signIn} disabled={busy || !pasteKey.trim()} className="btn btn-secondary w-full">Sign in</button>
                <p className="text-micro text-ink-mute">The key is kept in this browser&rsquo;s local storage until you sign out.</p>
              </div>
            </section>
          ) : (
            <>
              {revealedOwnerKey && <SecretBox title="Your sign-in key (shown once)" secret={revealedOwnerKey} onDone={() => setRevealedOwnerKey(null)} downloadName="aegistrust-sign-in-key.txt" />}

              <section className="card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="font-mono text-micro text-ink-mute">
                  {isApprover ? 'Signed in as an approver' : 'Signed in'} with <span className="text-brand-text">{ownerKey!.slice(0, 14)}…</span>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  {!isApprover && ownerKey && (
                    <button type="button" onClick={() => downloadSignInKey(ownerKey)} className="btn btn-secondary btn-sm min-h-11">
                      Download sign-in key
                    </button>
                  )}
                  {!isApprover && <button
                    type="button"
                    onClick={() => run(async () => {
                      const ids = await owner.revokeAll()
                      const plain = document.documentElement.dataset.audience !== 'developers'
                      setMessage({ text: plain ? `Stopped ${ids.length} assistant${ids.length === 1 ? '' : 's'}.` : `Kill switch: ${ids.length} agent(s) revoked.`, tone: 'ok' })
                    })}
                    disabled={busy || !agents.some(a => a.status === 'active')}
                    className="btn btn-danger btn-sm min-h-11"
                  >
                    <span className="for-everyone">Stop all my assistants</span>
                    <span className="for-developers">Revoke all agents</span>
                  </button>}
                  <button type="button" onClick={signOut} className="btn btn-secondary btn-sm min-h-11">Sign out</button>
                </div>
              </section>

              {!isApprover && <ConnectAppPanel />}

              {!isApprover && <section className={`${panel} space-y-5`}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <h2 className={sectionTitle}><span className="for-everyone">Assistants</span><span className="for-developers">Agents</span></h2>
                  <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const n = newAgentName.trim(); if (!n) return; run(async () => { const r = await owner.createAgent(n); try { window.localStorage.setItem('aegis.agentKey', r.agentKey) } catch { /* local only */ } setRevealedAgentKey({ name: n, key: r.agentKey }); setNewAgentName(''); setEditing(r.agent.id) }, 'Agent registered. Set its policy below; until then every request is blocked.') }}>
                    <label htmlFor="agent-name" className="sr-only">Agent name</label>
                    <input id="agent-name" value={newAgentName} onChange={e => setNewAgentName(e.target.value)} placeholder="Assistant name" maxLength={80} className="field min-h-11" />
                    <button disabled={busy || !newAgentName.trim()} className="btn btn-primary min-h-11"><span className="for-everyone">Add</span><span className="for-developers">Register</span></button>
                  </form>
                </div>
                {revealedAgentKey && <SecretBox title={`API key for “${revealedAgentKey.name}” (shown once)`} secret={revealedAgentKey.key} onDone={() => setRevealedAgentKey(null)} />}
                {agents.length === 0 ? (
                  <p className="text-sm text-ink-mute">No agents yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {agents.map(a => (
                      <li key={a.id} className="space-y-3 rounded-md border border-hairline bg-canvas p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="font-medium text-ink">{a.name}</div>
                            <div className="font-mono text-[11px] text-ink-mute">{a.id} · key {a.keyPrefix}…</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`${statusPill} ${a.status === 'active' ? 'border-emerald-200 bg-brand-tint text-brand-text' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{a.status.toUpperCase()}</span>
                            {a.status === 'active' && (
                              <>
                                <button type="button" onClick={() => setEditing(editing === a.id ? null : a.id)} aria-expanded={editing === a.id} className="btn btn-secondary btn-sm min-h-11">{editing === a.id ? 'Close' : <><span className="for-everyone">Edit rules</span><span className="for-developers">Edit policy</span></>}</button>
                                <button type="button" onClick={() => run(async () => { await owner.revoke(a.id) }, document.documentElement.dataset.audience === 'developers' ? `${a.name} revoked. Its key is now blocked.` : `${a.name} is stopped. Its key is now blocked.`)} disabled={busy} className="btn btn-danger btn-sm min-h-11"><span className="for-everyone">Stop</span><span className="for-developers">Revoke</span></button>
                              </>
                            )}
                          </div>
                        </div>
                        <PolicySummary agent={a} />
                        {editing === a.id && a.status === 'active' && (
                          <>
                            <div className="for-everyone">
                              <FriendlyPolicyEditor agent={a} busy={busy} onSave={policy => run(async () => { await owner.setPolicy(a.id, policy); setEditing(null) }, 'Rules saved.')} />
                            </div>
                            <div className="for-developers">
                              <PolicyEditor agent={a} busy={busy} onSave={policy => run(async () => { await owner.setPolicy(a.id, policy); setEditing(null) }, 'Policy saved.')} />
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>}

              {!isApprover && <section className={`${panel} space-y-4`}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div className="space-y-1">
                    <h2 className={sectionTitle}>People who can approve</h2>
                    <p className="max-w-2xl text-micro text-ink-mute">Optional. On your own, you approve everything yourself. Add people when a rule should need more than one approval (e.g. <code className="text-ink-2">public_alert: always; 2 approvers</code>). Each person gets their own key that can only see and vote on the queue.</p>
                  </div>
                  <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const n = newPersonName.trim(); if (!n) return; run(async () => { const r = await owner.addApprover(n); setRevealedApproverKey({ name: n, key: r.approverKey }); setNewPersonName('') }, 'Person added. Give them their key privately; it is shown once.') }}>
                    <label htmlFor="person-name" className="sr-only">Person&rsquo;s name</label>
                    <input id="person-name" value={newPersonName} onChange={e => setNewPersonName(e.target.value)} placeholder="Name, e.g. Duty officer" maxLength={80} className="field" />
                    <button disabled={busy || !newPersonName.trim()} className="btn btn-primary">Add person</button>
                  </form>
                </div>
                {revealedApproverKey && <SecretBox title={`Approver key for “${revealedApproverKey.name}” (shown once)`} secret={revealedApproverKey.key} onDone={() => setRevealedApproverKey(null)} />}
                <ul className="space-y-2">
                  <li className="flex items-center justify-between rounded-md border border-hairline bg-canvas px-4 py-2.5 text-sm"><span className="text-ink">You (owner)</span><span className="font-mono text-[11px] text-brand-text">ALWAYS COUNTS AS ONE</span></li>
                  {people.map(person => (
                    <li key={person.id} className="flex items-center justify-between rounded-md border border-hairline bg-canvas px-4 py-2.5 text-sm">
                      <span className="text-ink">{person.name} <span className="font-mono text-[11px] text-ink-mute">key {person.keyPrefix}…</span></span>
                      {person.status === 'active' ? (
                        <button type="button" onClick={() => run(async () => { const r = await owner.removeApprover(person.id); setMessage({ text: `${person.name} removed. Their key no longer works${r.cancelled ? `; ${r.cancelled} approval(s) that depended on them were cancelled` : ''}.`, tone: 'ok' }) })} disabled={busy} className="btn btn-danger btn-sm">Remove</button>
                      ) : (
                        <span className="font-mono text-[11px] text-rose-700">REMOVED</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>}

              <section className={`${panel} space-y-4`}>
                <h2 className={sectionTitle}>Waiting for your approval <span className="text-sm font-normal text-ink-mute">({pending.length})</span></h2>
                {pending.length === 0 ? (
                  <p className="text-sm text-ink-mute">Nothing is held right now.</p>
                ) : (
                  <ul className="space-y-3">
                    {pending.map(p => (
                      <li key={p.id} className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-4">
                        <div className="flex flex-wrap justify-between gap-2">
                          <div className="text-sm text-amber-950"><span className="font-semibold">{p.agentName}</span> wants to <span className="font-semibold">{p.action}</span>{p.amount > 0 && <> for <span className="font-semibold">${p.amount.toFixed(2)}</span></>}{(p.requiredApprovals ?? 1) > 1 && <> · <span className="font-semibold">{p.approvals ?? 0} of {p.requiredApprovals} approvals</span></>}</div>
                          <div className="font-mono text-[11px] text-amber-900">expires {new Date(p.expiresAt).toLocaleTimeString()}</div>
                        </div>
                        <div className="break-all font-mono text-[11px] text-ink-mute">scopes [{p.scopes.join(', ')}]{p.params ? ` · params ${JSON.stringify(p.params)}` : ''}</div>
                        <div className="flex gap-2 pt-1">
                          <button type="button" onClick={() => run(async () => { const r = await owner.decide(p.id, true); if (r.status === 'pending') setMessage({ text: `Your approval is recorded: ${r.approvals} of ${r.requiredApprovals}. Waiting for another person.`, tone: 'ok' }) }, 'Approved. The agent can release this exact action once.')} disabled={busy} className="btn btn-primary btn-sm">Approve</button>
                          <button type="button" onClick={() => run(async () => { await owner.decide(p.id, false) }, 'Denied.')} disabled={busy} className="btn btn-danger-outline btn-sm">Deny</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {!isApprover && <section className={`${panel} space-y-4`}>
                <div className="flex items-center justify-between">
                  <h2 className={sectionTitle}><span className="for-everyone">History</span><span className="for-developers">Decision log</span></h2>
                  <span className="font-mono text-[11px] text-ink-mute"><span className="for-everyone">Newest first</span><span className="for-developers">append-only · newest first</span></span>
                </div>
                <div className="for-everyone"><DecisionTable rows={log} plain /></div>
                <div className="for-developers"><DecisionTable rows={log} /></div>
              </section>}
            </>
          )}

          <p className="text-micro text-ink-mute">
            New to AegisTrust? Try rules first in the <Link href="/sandbox" className="link">practice room</Link>, then <Link href="/connect" className="link">connect an assistant</Link>. No account needed for the practice room.
          </p>
        </div>
      </div>
    </PageShell>
  )
}

function SecretBox({ title, secret, onDone, downloadName }: { title: string; secret: string; onDone: () => void; downloadName?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="space-y-2 rounded-md border border-emerald-200 bg-brand-tint p-4" role="status">
      <div className="text-sm font-semibold text-ink">{title}</div>
      <p className="text-sm text-ink-mute">Keep this private. AegisTrust cannot show it again.</p>
      <code className="code-block block break-all p-3 text-micro">{secret}</code>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={() => { navigator.clipboard?.writeText(secret).then(() => setCopied(true)).catch(() => undefined) }} className="btn btn-primary btn-sm min-h-11">{copied ? 'Copied' : 'Copy'}</button>
        {downloadName && <button type="button" onClick={() => downloadSignInKey(secret, downloadName)} className="btn btn-secondary btn-sm min-h-11">Download sign-in key</button>}
        <button type="button" onClick={onDone} className="btn btn-secondary btn-sm min-h-11">I saved it</button>
      </div>
    </div>
  )
}

function PolicySummary({ agent }: { agent: AgentView }) {
  const p = agent.policy
  if (!p) return <p className="text-sm text-amber-800"><span className="for-everyone">No rules yet, so every request is stopped.</span><span className="for-developers">No policy yet: every request from this agent is blocked (fail closed).</span></p>
  const ask = p.alwaysRequireApproval ? 'Asks you before every action.' : p.approvalThreshold === null ? 'Does not ask just because of the price.' : `Asks you above $${p.approvalThreshold.toFixed(2)} when a job has no rule of its own.`
  const spend = p.perActionCap === null ? 'Spending is off.' : `Up to $${p.perActionCap.toFixed(2)} on one action.`
  return (
    <>
      <p className="for-everyone text-sm text-ink-mute">{spend} {ask} {p.allowedScopes.length > 0 ? `Allowed jobs: ${p.allowedScopes.join(', ')}.` : 'No jobs are on the allowed list.'}</p>
      <p className="for-developers font-mono text-micro text-ink-mute">
      {p.perActionCap === null
        ? 'no spending'
        : `≤ $${p.perActionCap.toFixed(2)}/action · $${(p.windowCap ?? p.perActionCap).toFixed(2)} per ${Math.round(p.windowSeconds / 3600) || 1}h rolling`}{' '}
      · approval{' '}
      {p.alwaysRequireApproval ? 'always' : p.approvalThreshold === null ? 'never' : `over $${p.approvalThreshold.toFixed(2)}`} · scopes [{p.allowedScopes.join(', ')}]
      {Object.keys(p.scopeRules ?? {}).length > 0 && <> · per type [{formatScopeRules(p.scopeRules ?? {}).split('\n').join(' | ')}]</>}
      </p>
    </>
  )
}

/**
 * One rule per line, segments separated by ";":
 *   pump: always; max 6 per hour; zone in VING1|AUSG1; litres_per_min <= 5000
 *   email: over 50 recipients
 *   purchase: over 200            (a threshold without a unit is dollars)
 *   read: never
 */
const PERIODS: Record<string, number> = { minute: 60, hour: 3600, day: 86_400, week: 604_800 }

function formatScopeRules(rules: Record<string, ScopeRule>): string {
  return Object.entries(rules)
    .map(([scope, r]) => {
      const seg: string[] = []
      if (r.approval === 'over') seg.push(`over ${r.threshold}${r.measure ? ' ' + r.measure : ''}`)
      else if (r.approval) seg.push(r.approval)
      if (r.rate) {
        const named = Object.entries(PERIODS).find(([, secs]) => secs === r.rate!.perSeconds)
        seg.push(`max ${r.rate.max} per ${named ? named[0] : r.rate.perSeconds + 's'}`)
      }
      for (const [param, values] of Object.entries(r.allowedValues ?? {})) seg.push(`${param} in ${values.join('|')}`)
      for (const [m, limit] of Object.entries(r.maxPerAction ?? {})) seg.push(`${m} <= ${limit}`)
      if (r.allowedActions) seg.push(`actions ${r.allowedActions.join('|')}`)
      if (r.approvers && r.approvers > 1) seg.push(`${r.approvers} approvers`)
      return `${scope}: ${seg.join('; ')}`
    })
    .join('\n')
}

function parseValue(v: string): string | number | boolean {
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v)
  if (v === 'true' || v === 'false') return v === 'true'
  return v
}

function parseScopeRulesText(text: string): Record<string, ScopeRule> {
  const out: Record<string, ScopeRule> = {}
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    const head = /^([A-Za-z0-9_.:-]{1,64})\s*:\s*(.+)$/.exec(line)
    if (!head) throw new Error(`Rule "${line}" must start with an action type, e.g. "pump: always"`)
    const rule: ScopeRule = {}
    for (const raw of head[2].split(';').map(x => x.trim()).filter(Boolean)) {
      let m: RegExpExecArray | null
      if ((m = /^(always|never)$/i.exec(raw))) rule.approval = m[1].toLowerCase() as 'always' | 'never'
      else if ((m = /^over\s+([0-9]+(?:\.[0-9]+)?)(?:\s+([A-Za-z0-9_.-]{1,64}))?$/i.exec(raw))) {
        rule.approval = 'over'
        rule.threshold = Number(m[1])
        if (m[2]) rule.measure = m[2]
      } else if ((m = /^max\s+([0-9]+)\s+per\s+(minute|hour|day|week|([0-9]+)\s*s)$/i.exec(raw))) {
        rule.rate = { max: Number(m[1]), perSeconds: m[3] ? Number(m[3]) : PERIODS[m[2].toLowerCase()] }
      } else if ((m = /^([1-5])\s+approvers?$/i.exec(raw))) {
        rule.approvers = Number(m[1])
      } else if ((m = /^actions\s+(.+)$/i.exec(raw))) {
        rule.allowedActions = m[1].split('|').map(a => a.trim()).filter(Boolean)
      } else if ((m = /^([A-Za-z0-9_.-]{1,64})\s+in\s+(.+)$/.exec(raw))) {
        rule.allowedValues = { ...(rule.allowedValues ?? {}), [m[1]]: m[2].split('|').map(v => parseValue(v.trim())).filter(v => v !== '') }
      } else if ((m = /^([A-Za-z0-9_.-]{1,64})\s*<=\s*([0-9]+(?:\.[0-9]+)?)$/.exec(raw))) {
        rule.maxPerAction = { ...(rule.maxPerAction ?? {}), [m[1]]: Number(m[2]) }
      } else {
        throw new Error(`"${raw}" in "${head[1]}" is not a rule. Use: always | never | over 200 [unit] | max 6 per hour | zone in A|B | litres <= 5000 | actions a|b | 2 approvers`)
      }
    }
    out[head[1]] = rule
  }
  return out
}

function PolicyEditor({ agent, busy, onSave }: { agent: AgentView; busy: boolean; onSave: (p: { perActionCap?: number; windowCap?: number; windowSeconds: number; approvalThreshold: number | null; alwaysRequireApproval: boolean; allowedScopes: string[]; scopeRules: Record<string, ScopeRule> }) => void }) {
  const p = agent.policy
  // Money is optional: blank = this agent may not spend at all.
  const [perAction, setPerAction] = useState(p?.perActionCap == null ? '' : String(p.perActionCap))
  const [windowCap, setWindowCap] = useState(p?.windowCap == null ? '' : String(p.windowCap))
  const [windowHours, setWindowHours] = useState(String(p ? p.windowSeconds / 3600 : 24))
  const [threshold, setThreshold] = useState(p?.approvalThreshold === null ? '' : String(p?.approvalThreshold ?? 50))
  const [always, setAlways] = useState(p?.alwaysRequireApproval ?? false)
  const [scopes, setScopes] = useState((p?.allowedScopes ?? ['read']).join(', '))
  const [rulesText, setRulesText] = useState(formatScopeRules(p?.scopeRules ?? {}))
  const [rulesError, setRulesError] = useState<string | null>(null)
  const label = 'space-y-1.5 text-micro text-ink-2'
  const code = 'rounded-xs bg-canvas-soft px-1 text-ink'
  return (
    <form
      className="grid gap-3 border-t border-hairline pt-4 sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={e => {
        e.preventDefault()
        let scopeRules: Record<string, ScopeRule>
        try {
          scopeRules = parseScopeRulesText(rulesText)
        } catch (err) {
          setRulesError((err as Error).message)
          return
        }
        setRulesError(null)
        onSave({
          perActionCap: perAction.trim() === '' ? undefined : Number(perAction),
          windowCap: windowCap.trim() === '' ? undefined : Number(windowCap),
          windowSeconds: Math.round(Number(windowHours) * 3600),
          approvalThreshold: threshold.trim() === '' ? null : Number(threshold),
          alwaysRequireApproval: always,
          allowedScopes: scopes.split(',').map(s => s.trim()).filter(Boolean),
          scopeRules,
        })
      }}
    >
      <label className={label}><span className="block">Per-action spending cap ($, blank = no spending)</span><input type="number" min={0} step="0.01" value={perAction} onChange={e => setPerAction(e.target.value)} className="field" /></label>
      <label className={label}><span className="block">Rolling spending cap ($, optional)</span><input type="number" min={0} step="0.01" value={windowCap} onChange={e => setWindowCap(e.target.value)} className="field" /></label>
      <label className={label}><span className="block">Window length (hours)</span><input type="number" min={0.02} max={720} step="0.01" value={windowHours} onChange={e => setWindowHours(e.target.value)} className="field" /></label>
      <label className={label}><span className="block">Approval over ($, blank = never)</span><input type="number" min={0} step="0.01" value={threshold} onChange={e => setThreshold(e.target.value)} className="field" /></label>
      <label className={`${label} sm:col-span-2`}><span className="block">Allowed scopes (comma separated)</span><input value={scopes} onChange={e => setScopes(e.target.value)} className="field font-mono" /></label>
      <label className="flex items-center gap-2 text-micro text-ink-2"><input type="checkbox" checked={always} onChange={e => setAlways(e.target.checked)} className="h-4 w-4 accent-[#047857]" />Require approval for every action</label>
      <label className={`${label} sm:col-span-2 lg:col-span-3`}>
        <span className="block leading-relaxed">Rules per action type (optional, one line each, parts separated by <code className={code}>;</code>), e.g. <code className={code}>pump: always; max 6 per hour; zone in VING1|AUSG1; litres_per_min &lt;= 5000; actions start_pump|stop_pump</code> · <code className={code}>email: over 50 recipients</code> · <code className={code}>read: never</code>. Approval here overrides the rule above for that type only; limits are always enforced.</span>
        <textarea rows={3} value={rulesText} onChange={e => setRulesText(e.target.value)} aria-invalid={rulesError !== null} aria-describedby={rulesError ? `rules-error-${agent.id}` : undefined} className="field font-mono" placeholder={'pump: always; max 6 per hour; zone in VING1|AUSG1\npublic_alert: always\nread: never'} />
        {rulesError && <span id={`rules-error-${agent.id}`} role="alert" className="block text-rose-700">{rulesError}</span>}
      </label>
      <div className="sm:col-span-2 lg:col-span-3"><button disabled={busy} className="btn btn-primary btn-sm">Save policy</button></div>
    </form>
  )
}

/** Connect an app with one button: the app then asks for exactly what it needs and you approve. */
function ConnectAppPanel() {
  const [other, setOther] = useState('')
  const [otherError, setOtherError] = useState<string | null>(null)
  return (
    <section className={`${panel} space-y-4`}>
      <div>
        <h2 className={sectionTitle}>Connect an app</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-mute">Pick an app. It will show you, in plain words, what it wants to do. You choose what it may do and who approves, then press Approve. No keys to copy.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {CONNECT_APPS.map(app => (
          <li key={app.site} className="flex flex-col justify-between gap-3 rounded-md border border-hairline p-4">
            <div>
              <p className="font-medium text-ink">{app.name} <span className="font-normal text-ink-mute">· {app.site}</span></p>
              <p className="mt-1 text-sm text-ink-mute">{app.description}</p>
            </div>
            <a href={app.startUrl} className="btn btn-primary self-start">Connect {app.name}</a>
          </li>
        ))}
      </ul>
      <details className="text-sm">
        <summary className="cursor-pointer text-ink-mute hover:text-ink">Another app gave me a connect link</summary>
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={e => {
            e.preventDefault()
            const url = safeStartUrl(other)
            if (!url) return setOtherError('Paste the full https:// link the app gave you.')
            window.location.assign(url)
          }}
        >
          <label htmlFor="other-app" className="sr-only">Connect link</label>
          <input id="other-app" value={other} onChange={e => { setOther(e.target.value); setOtherError(null) }} placeholder="https://…" className="field" />
          <button type="submit" className="btn btn-secondary shrink-0">Continue</button>
        </form>
        {otherError && <p className="mt-2 text-rose-700">{otherError}</p>}
      </details>
    </section>
  )
}
