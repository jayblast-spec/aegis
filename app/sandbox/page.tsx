import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'
import { PageShell, NextStep } from '../components/PageShell'
import { SandboxClient } from './SandboxClient'
import { MotionProvider } from '../components/MotionProvider'

export const metadata: Metadata = {
  title: 'Sandbox — Interactive Agent Governance Sandbox | Aegis',
  description: 'Set boundaries, then fire sample agent actions. Each one is a real request to the live /api/enforce endpoint, decided server-side and written to a durable decision log.',
  alternates: { canonical: `${SITE_URL}/sandbox` },
}

export default function SandboxPage() {
  return (
    <PageShell>
      <MotionProvider>
        <SandboxClient />
      </MotionProvider>
      <NextStep href="/ledger" label="Next" title="Every decision, on the record" />
    </PageShell>
  )
}
