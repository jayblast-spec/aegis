import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'
import { PageShell, NextStep } from '../components/PageShell'
import { SandboxClient } from './SandboxClient'
import { MotionProvider } from '../components/MotionProvider'

export const metadata: Metadata = {
  title: 'Sandbox — Interactive Agent Governance Sandbox | AegisTrust',
  description: 'Set boundaries, then fire sample agent actions. Each one is a real request to the live /api/enforce endpoint, decided server-side and written to a durable decision log.',
  alternates: { canonical: `${SITE_URL}/sandbox` },
}

export default function SandboxPage() {
  return (
    <PageShell>
      {/* Static intro and guide are server-rendered; only the interactive tool hydrates. */}
      <section className="border-b border-hairline">
        <div className="container-page py-14 md:py-20">
          <span className="eyebrow">Sandbox</span>
          <h1 className="mt-5 max-w-4xl text-display-lg text-ink md:text-display-xl">Try the rules <span className="accent">live</span>. No signup.</h1>
          <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
            Set boundaries, then fire sample agent actions. Each one is a real request to the live <code className="rounded-xs bg-canvas-soft px-1 py-0.5 text-[0.9em] text-ink">/api/enforce</code> endpoint with a real agent key, decided server-side and written to a durable decision log. The actions themselves are samples: no email is sent and no money moves.
          </p>
        </div>
      </section>

      <section className="border-b border-hairline bg-brand-tint/60">
        <div className="container-page py-10 md:py-12">
          <span className="eyebrow">In plain words</span>
          <p className="mt-4 max-w-3xl text-[19px] leading-relaxed text-ink">
            This is a safe practice room. Pretend you have given an AI assistant some jobs to do. Set its limits, then press the sample actions and watch AegisTrust answer each one, for real, without anything actually happening.
          </p>
          <ol className="mt-8 grid border-l border-t border-hairline bg-canvas sm:grid-cols-3">
            {[
              ['Pick an assistant', 'Choose which AI agent you are testing. Each one gets its own key and its own rules.'],
              ['Set its limits', 'Choose a daily spending limit, when it must ask you first, and which kinds of action it may take.'],
              ['Press an action', 'Fire a sample request, such as paying a bill or emailing a client, and read the answer in the log.'],
            ].map(([t, d], i) => (
              <li key={t} className="border-b border-r border-hairline p-5">
                <span className="font-mono text-micro text-brand-text">0{i + 1}</span>
                <h2 className="mt-2 font-semibold text-ink">{t}</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-mute">{d}</p>
              </li>
            ))}
          </ol>
          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
            <div className="flex gap-2"><dt className="font-mono font-semibold text-brand-text">Allowed</dt><dd className="text-ink-2">inside your rules, so it can go ahead.</dd></div>
            <div className="flex gap-2"><dt className="font-mono font-semibold text-amber-700">Held</dt><dd className="text-ink-2">waits until you approve it.</dd></div>
            <div className="flex gap-2"><dt className="font-mono font-semibold text-rose-700">Blocked</dt><dd className="text-ink-2">outside your rules; refused, with the reason.</dd></div>
          </dl>
        </div>
      </section>
      <MotionProvider>
        <SandboxClient />
      </MotionProvider>
      <NextStep href="/ledger" label="Next" title="Every decision, on the record" />
    </PageShell>
  )
}
