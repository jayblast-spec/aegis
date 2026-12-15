'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'

const OWNER_KEY_STORAGE = 'aegis.ownerKey'

type Choice = 'ask' | 'allow' | 'never'
type RequestedAction = {
  scope: string
  label: string
  description?: string
  actions?: string[]
  values?: Record<string, string[]>
  suggested?: Choice
}
type Parsed =
  | { ok: true; appName: string; redirectUri: string; host: string; state: string; challenge: string; actions: RequestedAction[]; appApproves: boolean }
  | { ok: false; error: string }

const SCOPE_RE = /^[A-Za-z0-9_.:-]{1,64}$/

function decodeRequest(raw: string | null): { actions: RequestedAction[]; approvals?: string } | null {
  if (!raw) return null
  try {
    const json = atob(raw.replace(/-/g, '+').replace(/_/g, '/'))
    const value = JSON.parse(decodeURIComponent(escape(json)))
    if (!value || !Array.isArray(value.actions) || value.actions.length === 0 || value.actions.length > 20) return null
    for (const a of value.actions) {
      if (!a || typeof a.scope !== 'string' || !SCOPE_RE.test(a.scope) || typeof a.label !== 'string' || !a.label.trim() || a.label.length > 120) return null
    }
    return value
  } catch {
    return null
  }
}

function parse(sp: URLSearchParams): Parsed {
  const appName = (sp.get('app') ?? '').trim()
  const redirectUri = sp.get('redirect_uri') ?? ''
  const state = sp.get('state') ?? ''
  const challenge = sp.get('code_challenge') ?? ''
  if (!appName || appName.length > 80) return { ok: false, error: 'The app did not say who it is.' }
  let host = ''
  try {
    const u = new URL(redirectUri)
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1'
    if (!(u.protocol === 'https:' || (u.protocol === 'http:' && local))) throw new Error()
    host = u.host
  } catch {
    return { ok: false, error: 'The app gave an unsafe return address.' }
  }
  if (sp.get('code_challenge_method') !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(challenge) || !state || state.length > 200) {
    return { ok: false, error: 'The app’s connection request is incomplete.' }
  }
  const req = decodeRequest(sp.get('request'))
  if (!req) return { ok: false, error: 'The app did not say what it wants to do.' }
  return { ok: true, appName, redirectUri, host, state, challenge, actions: req.actions, appApproves: req.approvals === 'app' }
}

function backTo(redirectUri: string, params: Record<string, string>) {
  const u = new URL(redirectUri)
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v)
  window.location.assign(u.toString())
}

export function ConnectClient() {
  const [parsed, setParsed] = useState<Parsed | null>(null)
  const [ownerKey, setOwnerKey] = useState<string | null>(null)
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  const [approver, setApprover] = useState<'app' | 'owner'>('owner')
  const [pasteKey, setPasteKey] = useState('')
  const [newKey, setNewKey] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const p = parse(new URLSearchParams(window.location.search))
    setParsed(p)
    if (p.ok) {
      setChoices(Object.fromEntries(p.actions.map(a => [a.scope, a.suggested ?? 'ask'])))
      setApprover(p.appApproves ? 'app' : 'owner')
    }
    setOwnerKey(window.localStorage.getItem(OWNER_KEY_STORAGE))
  }, [])

  const anyAllowed = useMemo(() => Object.values(choices).some(c => c !== 'never'), [choices])

  async function createAccount() {
    setBusy(true)
    setError(null)
    try {
      const r = await fetch('/api/owners', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label: 'My AegisTrust' }) })
      const body = await r.json()
      if (!r.ok) throw new Error(body.error ?? 'Could not create your account')
      window.localStorage.setItem(OWNER_KEY_STORAGE, body.ownerKey)
      setNewKey(body.ownerKey)
      setOwnerKey(body.ownerKey)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function signIn() {
    const k = pasteKey.trim()
    if (!k.startsWith('aeg_own_')) {
      setError('That is not an AegisTrust account key.')
      return
    }
    window.localStorage.setItem(OWNER_KEY_STORAGE, k)
    setOwnerKey(k)
    setError(null)
  }

  async function approve() {
    if (!parsed?.ok || !ownerKey) return
    setBusy(true)
    setError(null)
    const allowed = parsed.actions.filter(a => choices[a.scope] !== 'never')
    const policy = {
      allowedScopes: allowed.map(a => a.scope),
      scopeRules: Object.fromEntries(
        allowed.map(a => [
          a.scope,
          {
            approval: choices[a.scope] === 'ask' ? 'always' : 'never',
            ...(a.actions?.length ? { allowedActions: a.actions } : {}),
            ...(a.values && Object.keys(a.values).length ? { allowedValues: a.values } : {}),
          },
        ]),
      ),
    }
    try {
      const r = await fetch('/api/connect/authorize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${ownerKey}` },
        body: JSON.stringify({
          appName: parsed.appName,
          redirectUri: parsed.redirectUri,
          codeChallenge: parsed.challenge,
          codeChallengeMethod: 'S256',
          policy,
          approvals: approver,
        }),
      })
      const body = await r.json()
      if (r.status === 401) {
        window.localStorage.removeItem(OWNER_KEY_STORAGE)
        setOwnerKey(null)
        throw new Error('Please sign in to AegisTrust again.')
      }
      if (!r.ok) throw new Error(body.error ?? 'The connection could not be approved')
      backTo(parsed.redirectUri, { code: body.code, state: parsed.state })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  if (!parsed) return <div className="min-h-[60vh]" aria-busy="true" />

  return (
    <div className="mx-auto w-full max-w-xl px-5 py-12 sm:py-16">
      <div className="card p-6 shadow-float sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand text-ink" aria-hidden="true">
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.25} />
          </span>
          <span className="text-[19px] font-semibold tracking-[-0.02em] text-ink">
            Aegis<span className="text-brand-text">Trust</span>
          </span>
        </div>

        {!parsed.ok ? (
          <div className="mt-8">
            <h1 className="text-display-md text-ink">This connection can’t continue</h1>
            <p className="mt-3 text-ink-mute">{parsed.error} Go back to the app and try again.</p>
            <Link href="/console" className="btn btn-secondary mt-6">Open my AegisTrust</Link>
          </div>
        ) : (
          <>
            <h1 className="mt-8 text-display-md text-ink">
              Connect <span className="text-brand-text">{parsed.appName}</span> to your AegisTrust
            </h1>
            <p className="mt-3 text-ink-mute">
              {parsed.appName} will have to ask AegisTrust before it does anything below. You decide the rules. After you approve, you’ll return to <strong className="font-medium text-ink">{parsed.host}</strong>.
            </p>

            {!ownerKey ? (
              <div className="mt-8 space-y-4 rounded-md border border-hairline bg-canvas-soft p-5">
                <p className="font-medium text-ink">First, your AegisTrust account</p>
                <button type="button" onClick={createAccount} disabled={busy} className="btn btn-primary w-full">Create my AegisTrust account</button>
                <details className="text-sm">
                  <summary className="cursor-pointer text-ink-mute hover:text-ink">I already have an account</summary>
                  <div className="mt-3 flex gap-2">
                    <label htmlFor="connect-key" className="sr-only">Your account key</label>
                    <input id="connect-key" value={pasteKey} onChange={e => setPasteKey(e.target.value)} placeholder="Your account key" autoComplete="off" className="field font-mono" />
                    <button type="button" onClick={signIn} className="btn btn-secondary shrink-0">Sign in</button>
                  </div>
                </details>
              </div>
            ) : (
              <>
                {newKey && (
                  <div className="mt-6 rounded-md border border-emerald-200 bg-brand-tint p-4 text-sm text-ink-2">
                    <p className="font-medium text-ink">Your account is ready.</p>
                    <p className="mt-1">This browser keeps you signed in. Save your account key somewhere safe so you can sign in on another device.</p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm mt-3"
                      onClick={() => {
                        const blob = new Blob([`AegisTrust account key\n${newKey}\n`], { type: 'text/plain' })
                        const a = document.createElement('a')
                        a.href = URL.createObjectURL(blob)
                        a.download = 'aegistrust-account-key.txt'
                        a.click()
                        URL.revokeObjectURL(a.href)
                      }}
                    >
                      Save my key
                    </button>
                  </div>
                )}

                <fieldset className="mt-8">
                  <legend className="eyebrow">What {parsed.appName} may do</legend>
                  <ul className="mt-4 divide-y divide-hairline rounded-md border border-hairline">
                    {parsed.actions.map(a => (
                      <li key={a.scope} className="p-4">
                        <p className="font-medium text-ink">{a.label}</p>
                        {a.description && <p className="mt-0.5 text-sm text-ink-mute">{a.description}</p>}
                        <div role="radiogroup" aria-label={a.label} className="mt-3 grid grid-cols-3 gap-1 rounded-sm bg-canvas-soft p-1 text-sm">
                          {(['ask', 'allow', 'never'] as Choice[]).map(c => (
                            <label key={c} className={`cursor-pointer rounded-xs px-2 py-1.5 text-center transition-colors ${choices[a.scope] === c ? 'bg-canvas font-medium text-ink shadow-lift' : 'text-ink-mute hover:text-ink'}`}>
                              <input type="radio" name={`c-${a.scope}`} value={c} checked={choices[a.scope] === c} onChange={() => setChoices(s => ({ ...s, [a.scope]: c }))} className="sr-only" />
                              {c === 'ask' ? 'Ask me first' : c === 'allow' ? 'Allow' : 'Never'}
                            </label>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-micro text-ink-mute">Anything not listed here is always refused.</p>
                </fieldset>

                {parsed.appApproves && (
                  <fieldset className="mt-8">
                    <legend className="eyebrow">Who approves</legend>
                    <div className="mt-4 space-y-2 text-sm">
                      <label className="flex cursor-pointer gap-3 rounded-md border border-hairline p-3 has-[:checked]:border-brand-text">
                        <input type="radio" name="approver" checked={approver === 'app'} onChange={() => setApprover('app')} className="mt-1 accent-[#047857]" />
                        <span><span className="font-medium text-ink">The operators inside {parsed.appName}</span><span className="block text-ink-mute">They approve in {parsed.appName}. AegisTrust still checks every action, records it, and you can switch {parsed.appName} off here at any time.</span></span>
                      </label>
                      <label className="flex cursor-pointer gap-3 rounded-md border border-hairline p-3 has-[:checked]:border-brand-text">
                        <input type="radio" name="approver" checked={approver === 'owner'} onChange={() => setApprover('owner')} className="mt-1 accent-[#047857]" />
                        <span><span className="font-medium text-ink">Me, here in AegisTrust</span><span className="block text-ink-mute">Requests wait in your AegisTrust until you approve them.</span></span>
                      </label>
                    </div>
                  </fieldset>
                )}

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={approve} disabled={busy || !anyAllowed} className="btn btn-primary btn-lg flex-1">
                    Approve and connect
                  </button>
                  <button type="button" onClick={() => backTo(parsed.redirectUri, { error: 'access_denied', state: parsed.state })} disabled={busy} className="btn btn-secondary btn-lg">
                    Cancel
                  </button>
                </div>
                {!anyAllowed && <p className="mt-2 text-micro text-ink-mute">Allow or ask for at least one action, or cancel.</p>}
                <p className="mt-6 text-micro text-ink-mute">You can disconnect {parsed.appName} at any time from your AegisTrust console.</p>
              </>
            )}
            <div aria-live="polite">{error && <p className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}</div>
          </>
        )}
      </div>
    </div>
  )
}
