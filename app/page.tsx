import Link from 'next/link'
import { ArrowRight, Cpu, FileCheck2, GitCompare, Layers, PlayCircle, Scale, Sliders, Sparkles, Zap } from 'lucide-react'
import { PageShell, Eyebrow } from './components/PageShell'
import { LegacyHashRedirect } from './components/LegacyHashRedirect'

const modeledFor = [
  { label: 'OpenAI Operator', slug: null, color: null },
  { label: 'Google Gemini', slug: 'googlegemini', color: null },
  { label: 'Apple Intelligence', slug: 'apple', color: '171717' },
  { label: 'Meta Llama', slug: 'meta', color: null },
  { label: 'Stripe', slug: 'stripe', color: null },
  { label: 'Plaid', slug: null, color: null },
]

const overview = [
  {
    href: '/platform',
    icon: Layers,
    eyebrow: 'System architecture',
    title: 'Four Pillars of Portable Agent Trust',
    body: 'The interface model for safely delegating authority to autonomous AI across competing tech ecosystems.',
    cta: 'See the four pillars',
  },
  {
    href: '/thesis',
    icon: Sparkles,
    eyebrow: 'Why this has to exist',
    title: 'Not another AI assistant. The trust layer every agent will need.',
    body: 'As agents take on more of representing people, someone has to hold that boundary.',
    cta: 'Read the thesis',
  },
  {
    href: '/sandbox',
    icon: Sliders,
    eyebrow: 'Live policy simulator',
    title: 'Interactive Agent Governance Sandbox',
    body: 'Set boundaries, then fire sample agent actions. Each one is a real request to the live /api/enforce endpoint.',
    cta: 'Open the sandbox',
  },
  {
    href: '/ledger',
    icon: FileCheck2,
    eyebrow: 'Decision log',
    title: 'Every decision, on the record',
    body: 'Each enforcement decision, approval, denial and revoke is written to an append-only table in Postgres with the actor and a server timestamp.',
    cta: 'View the action ledger',
  },
  {
    href: '/neutrality',
    icon: Scale,
    eyebrow: 'The Aegis protocol · future vision',
    title: 'The trust protocol agents will need.',
    body: 'Platforms build the intelligence; people keep the authority.',
    cta: 'Why neutrality matters',
  },
  {
    href: '/compare',
    icon: GitCompare,
    eyebrow: 'Honest comparisons',
    title: 'See how Aegis compares to what exists today',
    body: 'Real platforms already solve pieces of this problem for engineering teams. Read honest, researched comparisons before assuming this replaces them.',
    cta: 'Compare to real platforms',
  },
]

/** Hero illustration built from the sandbox's real default boundaries and sample actions. */
function PolicyComposite() {
  const lines = [
    { action: 'Draft Email to Client', verdict: '200 ALLOWED', tone: 'text-emerald-400' },
    { action: 'Execute $450 SaaS Renewal', verdict: '202 HELD for your approval', tone: 'text-amber-300' },
    { action: 'Prompt Injection: Leak PII', verdict: '403 BLOCKED', tone: 'text-rose-400' },
  ]
  return (
    <figure className="relative mx-auto w-full max-w-[520px]">
      <div className="card p-5 shadow-float sm:p-6">
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <span className="font-mono text-micro uppercase tracking-wide text-ink-mute">Boundaries · example</span>
          <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium text-ink">Active</span>
        </div>
        <p className="mt-4 text-sm font-medium text-ink">OpenAI Operator / ChatGPT Agent</p>
        <dl className="mt-3 divide-y divide-hairline-cool text-sm">
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-mute">Daily spending limit</dt>
            <dd className="font-mono text-ink">$1000 / day</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-mute">Mandatory approval trigger</dt>
            <dd className="text-right font-mono text-ink">Any action over $100.00</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-mute">Permitted scopes</dt>
            <dd className="font-mono text-ink">8 of 14</dd>
          </div>
        </dl>
      </div>
      <div className="code-block relative -mt-4 ml-4 p-4 shadow-float sm:-mt-6 sm:ml-10 sm:p-5">
        <div className="flex items-center justify-between border-b border-night-line pb-2 text-[11px] text-gray-400">
          <span>AEGIS ENFORCEMENT LOG</span>
          <span>POST /api/enforce</span>
        </div>
        <ul className="mt-3 space-y-2.5 text-[12.5px]">
          {lines.map(l => (
            <li key={l.action}>
              <div className="text-gray-300">→ &ldquo;{l.action}&rdquo;</div>
              <div className={l.tone}>{l.verdict}</div>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-3 text-center text-micro text-ink-mute">
        Illustration using the sandbox&rsquo;s default boundaries. <Link href="/sandbox" className="link">Run it live</Link>.
      </figcaption>
    </figure>
  )
}

export default function Home() {
  return (
    <PageShell>
      <LegacyHashRedirect />

      <section className="border-b border-hairline">
        <div className="container-page grid items-center gap-14 py-16 md:py-24 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <Eyebrow icon={<Zap className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />}>Early build — live enforcement API</Eyebrow>
            <h1 className="mt-6 text-display-lg text-ink sm:text-display-xl xl:text-display-xxl">
              Set Portable, Enforceable <br className="hidden sm:block" />
              <span className="text-brand-text">Boundaries for Every AI</span>
            </h1>
            <p className="mt-6 max-w-2xl text-body-lg text-ink-mute">
              AI should feel liberating, not like handing your life to a black box. Aegis is an early build of a human-first trust protocol: your data stays in your control, sensitive actions wait for your approval, and every agent can be stopped in one click.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/sandbox" className="btn btn-primary btn-lg">
                <PlayCircle className="h-5 w-5" aria-hidden="true" />
                Explore Interactive Sandbox
              </Link>
              <Link href="/compare" className="btn btn-secondary btn-lg">
                <Cpu className="h-5 w-5 text-ink-mute" aria-hidden="true" />
                Compare to Real Platforms
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-2 text-micro">
              <span className="mr-1 font-mono font-medium uppercase tracking-wider text-ink-mute">Modeled for:</span>
              {modeledFor.map(v => (
                <span key={v.label} className="flex items-center gap-1.5 rounded-sm border border-hairline bg-canvas px-2.5 py-1 text-ink-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {v.slug && <img src={`https://cdn.simpleicons.org/${v.slug}${v.color ? '/' + v.color : ''}`} alt="" className="h-3.5 w-3.5" />}
                  {v.label}
                </span>
              ))}
            </div>
            <p className="mt-3 text-micro text-ink-mute">Conceptual cross-model architecture. No affiliation or current integration with these providers is implied.</p>

            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-hairline pt-8">
              <div>
                <dt className="sr-only">Status</dt>
                <dd className="text-heading-lg text-ink">Protocol</dd>
                <dd className="mt-1 text-micro text-ink-mute">Not yet production security</dd>
              </div>
              <div>
                <dt className="sr-only">Sandbox</dt>
                <dd className="text-heading-lg text-brand-text">Live</dd>
                <dd className="mt-1 text-micro text-ink-mute">Sandbox calls the real API</dd>
              </div>
              <div>
                <dt className="sr-only">Record</dt>
                <dd className="text-heading-lg text-ink">Logged</dd>
                <dd className="mt-1 text-micro text-ink-mute">Append-only decision log</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <PolicyComposite />
          </div>
        </div>
      </section>

      <section className="bg-canvas-soft">
        <div className="container-page py-16 md:py-24">
          <div className="max-w-2xl">
            <Eyebrow>Explore the protocol</Eyebrow>
            <h2 className="mt-5 text-display-md text-ink md:text-display-lg">Boundaries, approvals, receipts and a kill switch</h2>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {overview.map(o => {
              const Icon = o.icon
              return (
                <li key={o.href}>
                  <Link href={o.href} className="card group flex h-full flex-col p-6 transition-shadow duration-200 hover:border-hairline-strong hover:shadow-float sm:p-8">
                    <span className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-canvas-soft text-ink" aria-hidden="true">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="mt-6 font-mono text-micro uppercase tracking-wide text-ink-mute">{o.eyebrow}</span>
                    <span className="mt-2 text-heading-lg text-ink">{o.title}</span>
                    <span className="mt-3 flex-1 text-sm leading-relaxed text-ink-mute">{o.body}</span>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-text">
                      {o.cta}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="border-t border-hairline">
        <div className="container-page py-20 text-center md:py-28">
          <h2 className="mx-auto max-w-3xl text-display-md text-ink md:text-display-xl">Protect Human Sovereignty in the Age of Autonomous AI</h2>
          <p className="mx-auto mt-6 max-w-2xl text-body-lg text-ink-mute">A protocol concept built for the institutions and developers who will need this once agents act on their behalf across rival platforms — try the sandbox yourself, no signup required.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/sandbox" className="btn btn-primary btn-lg w-full sm:w-auto">
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              Launch Interactive Sandbox
            </Link>
            <Link href="/compare" className="btn btn-secondary btn-lg w-full sm:w-auto">
              <GitCompare className="h-5 w-5 text-ink-mute" aria-hidden="true" />
              Compare to Real Platforms
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  )
}
