'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { AUDIENCE_EVENT, AUDIENCE_STORAGE_KEY, readStoredAudience, writeAudience, type Audience } from '../lib/audience'

export function useAudience() {
  const [mode, setMode] = useState<Audience>('everyone')

  useLayoutEffect(() => {
    const apply = () => {
      const next = readStoredAudience()
      document.documentElement.dataset.audience = next
      setMode(next)
    }
    apply()
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== AUDIENCE_STORAGE_KEY) return
      apply()
    }
    window.addEventListener(AUDIENCE_EVENT, apply)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(AUDIENCE_EVENT, apply)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return { mode, isDeveloper: mode === 'developers', setMode: writeAudience }
}

/** Two-way switch. The selected look comes from CSS on <html data-audience>, so the saved choice is right on first paint. */
export function AudienceToggle({ className = '' }: { className?: string }) {
  const { mode, setMode } = useAudience()
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  return (
    <div role="group" aria-label="Site mode" className={`inline-flex rounded-sm border border-hairline bg-canvas p-1 ${className}`}>
      <button
        type="button"
        data-mode="everyone"
        aria-pressed={ready ? mode === 'everyone' : undefined}
        onClick={() => setMode('everyone')}
        className="audience-choice"
      >
        <span className="sm:hidden">Everyone</span>
        <span className="hidden sm:inline">For Everyone</span>
      </button>
      <button
        type="button"
        data-mode="developers"
        aria-pressed={ready ? mode === 'developers' : undefined}
        onClick={() => setMode('developers')}
        className="audience-choice"
      >
        <span className="sm:hidden">Developers</span>
        <span className="hidden sm:inline">For Developers</span>
      </button>
    </div>
  )
}
