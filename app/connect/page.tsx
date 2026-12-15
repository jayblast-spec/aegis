import type { Metadata } from 'next'
import { ConnectClient } from './ConnectClient'

export const metadata: Metadata = {
  title: 'Connect an app | AegisTrust',
  robots: { index: false, follow: false },
}

/** Consent screen: an app asks to connect; the signed-in person sets its rules and approves. */
export default function ConnectPage() {
  return (
    <main id="main" className="min-h-screen bg-canvas-soft">
      <ConnectClient />
    </main>
  )
}
