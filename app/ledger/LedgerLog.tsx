'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { RefreshCw } from 'lucide-react'
import { AegisError, AegisOwner, type DecisionLogEntry } from '@/lib/aegisSDK'
import { loadSandbox } from '../lib/sandboxStore'
import { ServerLogPanel } from '../components/ServerLogPanel'
import { useAudience } from '../components/AudienceToggle'

/** Reads this browser's sandbox decision log back from the server. */
export function LedgerLog() {
  const { isDeveloper } = useAudience()
  const [rows, setRows] = useState<DecisionLogEntry[]>([])
  const [revoked, setRevoked] = useState(false)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    let ownerKey: string | null = null
    try { ownerKey = window.localStorage.getItem('aegis.ownerKey') } catch { ownerKey = null }
    const sandbox = loadSandbox()
    const key = ownerKey && !ownerKey.startsWith('aeg_apr_') ? ownerKey : sandbox?.ownerKey
    if (!key) return
    setLoading(true)
    try {
      const owner = new AegisOwner(key)
      const [log, agents] = await Promise.all([owner.decisions({ limit: 30 }), owner.listAgents()])
      setRows(log)
      setRevoked(agents.length > 0 && !agents.some(a => a.status === 'active'))
    } catch (err) {
      // An expired throwaway owner simply means there is nothing to show yet.
      if (err instanceof AegisError && err.status === 401) setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('receipt')
    if (!id || rows.length === 0) return
    document.getElementById(`receipt-${id}`)?.scrollIntoView({ block: 'center' })
  }, [rows])

  return (
    <ServerLogPanel
      rows={rows}
      revoked={revoked}
      plain={!isDeveloper}
      empty={
        isDeveloper ? (
          <>
            No entries yet. Run an action in the <Link href="/sandbox" className="link">sandbox</Link>.
          </>
        ) : (
          <>
            Nothing here yet. Try a story in <Link href="/sandbox" className="link">Try it</Link>.
          </>
        )
      }
      action={
        <button type="button" onClick={refresh} disabled={loading} className="btn btn-secondary btn-sm" aria-label="Refresh decision log">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      }
    />
  )
}
