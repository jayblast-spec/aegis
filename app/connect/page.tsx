import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'
import { ConnectClient } from './ConnectClient'
import { ConnectKit } from './ConnectKit'

export const metadata: Metadata = {
  title: 'Connect AI: ChatGPT, Claude, Gemini, Grok, and automations | AegisTrust',
  description: 'Connect an assistant or automation to AegisTrust in about 2 minutes. AegisTrust answers only when the assistant calls the gate. It does not intercept chats on its own.',
  alternates: { canonical: `${SITE_URL}/connect` },
}

/** App consent stays on this path when an app sends its connection request. Otherwise this is the connection kit. */
export default async function ConnectPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const consent = typeof params.app === 'string' && typeof params.redirect_uri === 'string'
  if (consent) {
    return (
      <main id="main" className="min-h-screen bg-canvas-soft">
        <ConnectClient />
      </main>
    )
  }
  return <ConnectKit />
}
