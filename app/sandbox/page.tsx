import { Suspense } from 'react'
import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'
import { PageShell, NextStep } from '../components/PageShell'
import { SandboxClient } from './SandboxClient'
import { MotionProvider } from '../components/MotionProvider'

export const metadata: Metadata = {
  title: 'Try it: practice rules for a sample assistant | AegisTrust',
  description: 'Set simple rules and press a practice story. AegisTrust allows it, waits for your OK, or stops it. No sign-up. Sample assistants only. AegisTrust does not control ChatGPT or Gemini on its own.',
  alternates: { canonical: `${SITE_URL}/sandbox` },
}

export default function SandboxPage() {
  return (
    <PageShell>
      <section className="for-everyone border-b border-hairline">
        <div className="container-page py-12 md:py-16">
          <span className="eyebrow">Try it</span>
          <h1 className="mt-5 max-w-4xl text-display-lg text-ink md:text-display-xl">Practice the rules. <span className="accent">No</span> sign-up.</h1>
          <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
            Choose what a sample assistant may do, then press a story. You will see Allowed, Needs your OK, or Stopped. Nothing is sent and no money moves.
          </p>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-mute">
            These are practice assistants. AegisTrust does not control ChatGPT, Gemini, or other assistants on its own. It answers apps and assistants that connect to it, such as FloodOS.
          </p>
        </div>
      </section>
      <div className="for-developers">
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
      </div>
      <Suspense fallback={<p className="container-page py-10 text-sm text-ink-mute">Loading the practice room.</p>}>
        <MotionProvider>
          <SandboxClient />
        </MotionProvider>
      </Suspense>
      <div className="for-everyone">
        <NextStep href="/guides" label="Next" title="Read a short guide, then try the story." />
      </div>
      <div className="for-developers">
        <NextStep href="/ledger" label="Next" title="Every decision, on the record" />
      </div>
    </PageShell>
  )
}
