import type { Metadata } from 'next'
import Link from 'next/link'
import { FileCheck2, KeyRound, LayoutDashboard, ShieldAlert } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, Eyebrow, NextStep } from '../components/PageShell'
import { LedgerLog } from './LedgerLog'

export const metadata: Metadata = {
  title: 'Action Ledger — Every decision, on the record | Aegis',
  description: 'Each enforcement decision, approval, denial and revoke is written to an append-only table with the actor and a server timestamp.',
  alternates: { canonical: `${SITE_URL}/ledger` },
}

export default function LedgerPage() {
  return (
    <PageShell>
      <section>
        <div className="container-page grid items-start gap-12 py-14 md:py-20 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <Eyebrow icon={<FileCheck2 className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />}>Decision log</Eyebrow>
            <h1 className="text-display-lg text-ink">Every decision, on the record</h1>
            <p className="text-base leading-relaxed text-ink-mute">
              Each enforcement decision, approval, denial and revoke is written to an append-only table in Postgres with the actor and a server timestamp. The database rejects edits and deletes to it, including from the app itself. The rows on the right are your sandbox&rsquo;s, read back from the server.
            </p>
            <div className="space-y-3 pt-2">
              <div className="card flex items-start gap-3 p-4">
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-brand-text" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-medium text-ink">Single-use approvals</h2>
                  <p className="mt-1 text-caption text-ink-mute">Approving a held action mints one token bound to the hash of that exact request. A different amount, recipient or agent is refused, and a second use is refused.</p>
                </div>
              </div>
              <div className="card flex items-start gap-3 p-4">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-ink-mute" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-medium text-ink">Honest limits</h2>
                  <p className="mt-1 text-caption text-ink-mute">Aegis decides; it does not intercept. An agent that never calls the API is not stopped, and log entries are not cryptographically signed yet.</p>
                </div>
              </div>
            </div>
            <Link href="/console" className="btn btn-secondary">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Open the owner console
            </Link>
          </div>
          <div className="lg:col-span-8">
            <LedgerLog />
          </div>
        </div>
      </section>

      <NextStep href="/neutrality" label="Next" title="The trust protocol agents will need." />
    </PageShell>
  )
}
