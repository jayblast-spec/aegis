'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, ShieldCheck, ShieldOff } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { OAUTH_PROVIDERS } from '@/lib/oauthProviders'
import { AegisLogo } from '../../components/SiteChrome'

export default function OAuthCallbackPage() {
  const [status, setStatus] = useState<'working' | 'ok' | 'error'>('working')
  const [message, setMessage] = useState('Finishing the real connection…')

  useEffect(() => {
    const url = new URL(window.location.href)
    const code = url.searchParams.get('code')
    const stateParam = url.searchParams.get('state')
    const oauthError = url.searchParams.get('error')

    if (oauthError) {
      setStatus('error')
      setMessage(`The provider returned an error: ${oauthError}`)
      return
    }
    if (!code || !stateParam) {
      setStatus('error')
      setMessage('Missing authorization code or state from the provider redirect.')
      return
    }

    let providerId: string
    try {
      providerId = JSON.parse(atob(stateParam)).provider
    } catch {
      setStatus('error')
      setMessage('Could not read which provider this connection was for.')
      return
    }
    const provider = OAUTH_PROVIDERS[providerId]

    ;(async () => {
      const { data } = await supabase.auth.getSession()
      const session = data.session
      if (!session) {
        setStatus('error')
        setMessage('Your AegisTrust session expired during the redirect. Sign in again and retry.')
        return
      }

      const res = await fetch('/api/oauth/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ code, origin: window.location.origin, provider: providerId }),
      })
      const json = await res.json()

      if (!res.ok) {
        setStatus('error')
        setMessage(json.error || 'Failed to complete the connection.')
        return
      }

      setStatus('ok')
      setMessage(`Your ${provider?.label ?? providerId} account is now really connected to AegisTrust.`)
    })()
  }, [])

  const Icon = status === 'error' ? ShieldOff : status === 'ok' ? ShieldCheck : Loader2

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-canvas-soft px-4 text-ink">
      <AegisLogo compact />
      <div className="card w-full max-w-md space-y-4 p-8 text-center shadow-float" aria-live="polite">
        <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${status === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-brand-tint text-brand-text'}`}>
          <Icon className={`h-6 w-6 ${status === 'working' ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
        </div>
        <h1 className="text-heading-lg text-ink">{status === 'ok' ? 'Connected' : status === 'error' ? 'Something went wrong' : 'Connecting…'}</h1>
        <p className="text-sm text-ink-mute">{message}</p>
        <Link href="/ledger" className="btn btn-secondary mt-2">Back to AegisTrust</Link>
      </div>
    </main>
  )
}
