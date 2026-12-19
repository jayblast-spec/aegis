import type { Metadata } from 'next'
import Link from 'next/link'
import { KeyRound, LayoutDashboard } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, Eyebrow, NextStep } from '../components/PageShell'
import { LedgerLog } from './LedgerLog'
import { PlainWords, Faq } from '../components/Explain'

export const metadata: Metadata = {
  title: 'History: what your AI asked to do | AegisTrust',
  description: 'A plain-language history of what connected assistants asked to do, and whether AegisTrust allowed it, waited for you, or stopped it.',
  alternates: { canonical: `${SITE_URL}/ledger` },
}

export default function LedgerPage() {
  return (
    <PageShell>
      <section>
        <div className="container-page grid items-start gap-12 py-14 md:py-20 lg:grid-cols-12">
          <div className="for-everyone space-y-6 lg:col-span-4">
            <Eyebrow>History</Eyebrow>
            <h1 className="text-display-lg text-ink">What your assistants <span className="accent">asked</span> to do.</h1>
            <p className="text-base leading-relaxed text-ink-mute">
              Each time a connected assistant asks, AegisTrust writes the request and the answer. New lines can be added. Old lines are not edited or deleted. What you see here is from the practice room in this browser.
            </p>
            <div className="card flex items-start gap-3 p-4">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-brand-text" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-medium text-ink">A yes works once</h2>
                <p className="mt-1 text-caption text-ink-mute">Saying yes releases that exact request once. A different amount, recipient, or assistant is refused, and a second use is refused.</p>
              </div>
            </div>
            <Link href="/console" className="btn btn-secondary min-h-11">Open my rules</Link>
          </div>
          <div className="for-developers space-y-6 lg:col-span-4">
            <Eyebrow>Action Ledger</Eyebrow>
            <h1 className="text-display-lg text-ink">Every decision, <span className="accent">on</span> the record.</h1>
            <p className="text-base leading-relaxed text-ink-mute">
              Every question an agent asks and every answer AegisTrust gives is written down with who did it and when. Entries can be added but never changed or deleted, not even by AegisTrust itself. The rows shown here are from your own sandbox session, read back from the server.
            </p>
            <div className="space-y-3 pt-2">
              <div className="card flex items-start gap-3 p-4">
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-brand-text" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-medium text-ink">Single-use approvals</h2>
                  <p className="mt-1 text-caption text-ink-mute">Approving a held action mints one token bound to the hash of that exact request. A different amount, recipient or agent is refused, and a second use is refused.</p>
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

      <PlainWords>
        <p>Think of a receipt book with numbered pages that can only be written in, never torn out. Each time an agent asks to do something, AegisTrust writes the request and its answer on the next line.</p>
        <p className="text-ink-mute">If something goes wrong, or someone asks &ldquo;why did the agent do that?&rdquo;, the answer is already written down: what was asked, what the rules said, and who approved it.</p>
      </PlainWords>

      <section className="border-b border-hairline">
        <div className="container-page py-14 md:py-20">
          <Eyebrow>What gets written down</Eyebrow>
          <dl className="mt-8 grid border-l border-t border-hairline sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Every request', 'What the agent asked to do, the details it gave, and whether it was allowed, held or blocked, with the reason.'],
              ['Every approval or refusal', 'Who said yes or no to a held request, and when.'],
              ['Releases', 'When an approved request was actually carried out, so one approval is never used twice.'],
              ['Expiries and cancellations', 'Requests nobody approved in time, and requests cancelled because an approver was removed.'],
              ['Rule changes', 'When the owner changed an agent’s rules.'],
              ['People and agents', 'When agents and approvers were added or revoked.'],
            ].map(([t, d]) => (
              <div key={t} className="border-b border-r border-hairline p-6">
                <dt className="font-semibold text-ink">{t}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-ink-mute">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Faq
        items={[
          { q: 'Can anyone edit or delete an entry?', a: 'No. The database itself refuses edits and deletes to the ledger, including from the AegisTrust app. New entries can only be added.' },
          { q: 'Who can see my history?', a: 'Only you, with your sign-in key. Each person sees only their own assistants and decisions. In For Developers that key is called the owner key.' },
          { q: 'Can the history be rewritten?', a: 'No. The database refuses edits and deletes to the ledger, including from the AegisTrust app itself. History can only grow, so what happened stays on the record.' },
        ]}
      />

      <div className="for-everyone">
        <NextStep href="/guides" label="Next" title="Read a short guide for everyday rules." />
      </div>
      <div className="for-developers">
        <NextStep href="/neutrality" label="Next" title="The trust protocol agents will need." />
      </div>
    </PageShell>
  )
}
