'use client'

import { useCallback, useEffect, useState } from 'react'

export function HardStopCard({ ownerKey }: { ownerKey: string | null }) {
  const [active, setActive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!ownerKey || ownerKey.startsWith('aeg_apr_')) return
    const res = await fetch('/api/hard-stop', { headers: { authorization: `Bearer ${ownerKey}` } })
    if (!res.ok) return
    const body = await res.json()
    setActive(Boolean(body.active))
  }, [ownerKey])

  useEffect(() => {
    void load()
  }, [load])

  async function setStop(next: boolean) {
    if (!ownerKey) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/hard-stop', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${ownerKey}` },
        body: JSON.stringify({ active: next }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not update Hard Stop')
      setActive(Boolean(body.active))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update Hard Stop')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`card space-y-3 p-5 sm:p-6 ${active ? 'border-rose-300 bg-rose-50' : ''}`}>
      <h2 className="text-heading-lg text-ink">Emergency Hard Stop</h2>
      <p className="text-sm leading-relaxed text-ink-2">
        Works from your phone anywhere. Flipping this freezes every connected AI at home or work immediately.
      </p>
      <p className="text-sm leading-relaxed text-ink-2">
        One stop for every assistant on this account that calls AegisTrust. It does not reach an assistant that never connects. Your saved rules stay in place. Resume puts them back in charge.
      </p>
      {active && (
        <p role="status" className="rounded-md border border-rose-300 bg-rose-100 px-3 py-3 text-sm font-semibold text-rose-900">
          HARD STOP ACTIVE: Every connected AI action is blocked until you resume
        </p>
      )}
      {!ownerKey || ownerKey.startsWith('aeg_apr_') ? (
        <p className="text-sm text-ink-mute">Sign in with your owner key to use Hard Stop.</p>
      ) : active ? (
        <button type="button" disabled={busy} onClick={() => setStop(false)} className="btn btn-primary btn-lg min-h-14 w-full text-base sm:w-auto">Resume Normal Rules</button>
      ) : (
        <button type="button" disabled={busy} onClick={() => setStop(true)} className="btn btn-danger btn-lg min-h-14 w-full text-base sm:w-auto">Activate Hard Stop</button>
      )}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </section>
  )
}
