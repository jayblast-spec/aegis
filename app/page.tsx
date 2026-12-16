import Link from 'next/link'
import { ArrowRight, Bot, Boxes, CreditCard, FileCheck2, GitCompare, Headset, Layers, Scale, Sliders, Sparkles, Terminal, Waves, Workflow } from 'lucide-react'
import { PageShell, SectionLabel } from './components/PageShell'
import { LegacyHashRedirect } from './components/LegacyHashRedirect'
import { ExampleTabs } from './components/ExampleTabs'

const explore = [
  { href: '/platform', icon: Layers, kind: 'Architecture', title: 'Four pillars of portable agent trust', body: 'How authority is delegated to an agent, limited, and taken back.', tags: ['boundaries', 'approvals', 'revoke'] },
  { href: '/sandbox', icon: Sliders, kind: 'Live', title: 'Interactive governance sandbox', body: 'Set boundaries, fire sample actions, and watch the real /api/enforce answer.', tags: ['no signup', 'real API'] },
  { href: '/ledger', icon: FileCheck2, kind: 'Record', title: 'Every decision, on the record', body: 'Each decision, approval, denial and revoke goes to an append-only log.', tags: ['append-only', 'audit'] },
  { href: '/thesis', icon: Sparkles, kind: 'Thesis', title: 'The trust layer every agent will need', body: 'As agents act for people, someone has to hold the boundary.', tags: ['why now'] },
  { href: '/neutrality', icon: Scale, kind: 'Vision', title: 'Neutral by design', body: 'Platforms build the intelligence; people keep the authority.', tags: ['portable', 'independent'] },
  { href: '/compare', icon: GitCompare, kind: 'Compare', title: 'AegisTrust, side by side', body: 'How AegisTrust differs from identity and permission tools, and where each one fits.', tags: ['Auth0', 'Permit.io', 'Cerbos'] },
]

const agentKinds = [
  { icon: Terminal, label: 'Your own scripts' },
  { icon: Bot, label: 'Agent frameworks' },
  { icon: Workflow, label: 'Workflow automations' },
  { icon: Waves, label: 'Operations systems' },
  { icon: CreditCard, label: 'Payment agents' },
  { icon: Headset, label: 'Support bots' },
]

const steps = [
  { n: '01', title: 'Create an owner key', body: 'Open the console and create an owner account. The key is shown once; AegisTrust keeps only its hash.' },
  { n: '02', title: 'Register an agent, set rules', body: 'Each agent gets its own key. Write rules per action type, and add people who can approve if you want more than one.' },
  { n: '03', title: 'Ask before acting', body: 'The agent calls /api/enforce before every action and gets allowed, held for approval, or blocked.' },
]

const enforceExample = `curl -X POST https://aegistrust.digital/api/enforce \\
  -H "Authorization: Bearer aeg_agt_…" \\
  -H "Content-Type: application/json" \\
  -d '{"action":"start_pump","scopes":["pump"],
       "params":{"zone":"VING1"},
       "measures":{"litres_per_min":4000}}'`

export default function Home() {
  return (
    <PageShell>
      <LegacyHashRedirect />

      {/* Hero: the shield artwork leads, headline and actions below it. */}
      <section className="relative overflow-hidden border-b border-hairline">
        <div className="hero-lattice pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-14 text-center md:py-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/aegis-shield-720.webp"
            srcSet="/brand/aegis-shield-360.webp 360w, /brand/aegis-shield-720.webp 720w"
            sizes="(min-width: 768px) 340px, 240px"
            width={340}
            height={340}
            alt="AegisTrust shield: Independent Trust and Delegation"
            fetchPriority="high"
            className="mx-auto h-60 w-60 rounded-[36px] shadow-[0_24px_60px_-20px_rgba(4,120,87,0.55)] ring-1 ring-black/10 md:h-[340px] md:w-[340px] md:rounded-[48px]"
          />
          <h1 className="mx-auto mt-10 max-w-4xl text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-display-xl lg:text-display-xxl">
            Every AI action, checked <span className="accent">before</span> it happens.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-body-lg text-ink-mute">
            AegisTrust sits between your agents and the real world. Each action is allowed, held for your approval, or blocked, by rules you set once.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/sandbox" className="btn btn-primary btn-lg">
              Try the sandbox
            </Link>
            <Link href="#what" className="btn btn-secondary btn-lg">
              What is AegisTrust?
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-caption text-ink-mute">
            <span>Sandbox needs no signup</span>
            <span>Live enforcement API</span>
            <Link href="/console" className="text-ink-2 underline decoration-hairline-strong underline-offset-4 hover:decoration-ink">Open the console</Link>
          </p>

          <div className="mt-16">
            <ExampleTabs />
            <p className="mt-4 text-micro text-ink-mute">Illustration using the console&rsquo;s real rule syntax. <Link href="/sandbox" className="link">Run actions live</Link>.</p>
          </div>
        </div>
      </section>

      {/* What is AegisTrust */}
      <section id="what" className="scroll-mt-20 border-b border-hairline">
        <div className="container-page py-16 md:py-24">
          <SectionLabel href="/platform" linkLabel="How it works">What is AegisTrust?</SectionLabel>
          <h2 className="mt-6 max-w-3xl text-display-md text-ink md:text-display-lg">Your agents keep working while you&rsquo;re away. Inside your rules.</h2>
          <p className="mt-6 max-w-3xl text-body-lg text-ink-mute">
            Any agent that can make an HTTPS request asks AegisTrust before it acts. Rules are per action type and need no money involved: a pump, a public alert and a payment each get their own.
          </p>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            <div>
              <h3 className="text-heading-md font-semibold text-ink">Set the rules once</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-mute">Allowed actions and values, rate limits, measured limits like litres a minute, and optional spending caps.</p>
            </div>
            <div>
              <h3 className="text-heading-md font-semibold text-ink">Approve what matters</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-mute">Sensitive actions wait for one person, or for several people when you choose. Each approval works once, for that exact request.</p>
            </div>
            <div>
              <h3 className="text-heading-md font-semibold text-ink">Stop anything</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-mute">Revoke one agent or all of them in one click. Every decision is written to an append-only log.</p>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/sandbox" className="btn btn-primary btn-lg">Try the sandbox</Link>
            <span className="text-caption text-ink-mute">No signup. Each action is a real call to the live API.</span>
          </div>
        </div>
      </section>

      {/* Get started */}
      <section className="border-b border-hairline">
        <div className="container-page py-16 md:py-24">
          <SectionLabel href="/console" linkLabel="Open the console">Get started</SectionLabel>
          <div className="mt-8 grid grid-cols-1 border border-hairline md:grid-cols-2">
            <div className="border-b border-hairline p-6 md:border-b-0 md:border-r md:p-8">
              <h3 className="text-heading-lg font-semibold text-ink">One call before every action</h3>
              <p className="mt-2 text-sm text-ink-mute">The agent sends what it wants to do. AegisTrust answers 200 allowed, 202 held, or 403 blocked.</p>
              <Link href="/console" className="btn btn-primary btn-lg mt-6 w-full sm:w-auto">Create an owner key</Link>
            </div>
            <div className="p-6 md:p-8">
              <span className="font-mono text-micro uppercase tracking-[0.14em] text-ink-mute">Request</span>
              <pre className="code-block mt-3 overflow-x-auto p-4 text-[12px]"><code>{enforceExample}</code></pre>
            </div>
          </div>
          <ol className="grid border-x border-b border-hairline md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.n} className={`p-6 md:p-8 ${i < steps.length - 1 ? 'border-b border-hairline md:border-b-0 md:border-r' : ''}`}>
                <span className="font-mono text-micro text-ink-mute">{s.n}</span>
                <h3 className="mt-2 font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-mute">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Explore */}
      <section className="border-b border-hairline">
        <div className="grid lg:grid-cols-[1fr_2fr]">
          <div className="flex flex-col border-b border-hairline px-5 py-12 sm:px-8 lg:border-b-0 lg:border-r lg:py-16">
            <h2 className="text-display-lg text-brand-text md:text-display-xl">Explore the protocol.</h2>
            <p className="mt-5 max-w-sm text-body-lg text-ink-mute">Boundaries, approvals, receipts and a kill switch, one page each.</p>
            <Link href="/platform" className="btn btn-secondary btn-lg mt-8 self-start lg:mt-auto">Start with the platform</Link>
          </div>
          <ul className="grid sm:grid-cols-2">
            {explore.map((o, i) => {
              const Icon = o.icon
              return (
                <li key={o.href} className={`border-hairline ${i < explore.length - (explore.length % 2 === 0 ? 2 : 1) ? 'border-b' : 'border-b sm:border-b-0'} ${i % 2 === 0 ? 'sm:border-r' : ''}`}>
                  <Link href={o.href} className="group flex h-full flex-col p-6 transition-colors hover:bg-canvas-soft sm:p-8">
                    <span className="flex items-center gap-2 font-mono text-micro uppercase tracking-[0.14em] text-ink-mute">
                      <Icon className="h-4 w-4 text-brand-text" aria-hidden="true" />
                      {o.kind}
                    </span>
                    <span className="mt-4 text-heading-lg font-semibold tracking-[-0.01em] text-ink">{o.title}</span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-ink-mute">{o.body}</span>
                    <span className="mt-5 flex flex-wrap gap-3 font-mono text-micro text-ink-mute">
                      {o.tags.map(t => <span key={t}>{t}</span>)}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* Works with any agent */}
      <section className="border-b border-hairline">
        <div className="container-page py-16 md:py-24">
          <SectionLabel href="/sandbox" linkLabel="See it decide">Works with any agent</SectionLabel>
          <ul className="mt-8 grid grid-cols-2 border-l border-t border-hairline sm:grid-cols-3 lg:grid-cols-6">
            {agentKinds.map(k => {
              const Icon = k.icon
              return (
                <li key={k.label} className="flex flex-col items-center gap-3 border-b border-r border-hairline px-3 py-8 text-center">
                  <Icon className="h-6 w-6 text-ink-mute" aria-hidden="true" />
                  <span className="text-sm font-medium text-ink-2">{k.label}</span>
                </li>
              )
            })}
          </ul>
          <p className="border-x border-b border-hairline px-5 py-4 font-mono text-micro text-ink-mute">
            If it can make an HTTPS request, it can ask <code className="text-ink-2">/api/enforce</code> first.
          </p>
        </div>
      </section>

      {/* Next places to go */}
      <section>
        <ul className="grid grid-cols-2 lg:grid-cols-4">
          {[
            { href: '/sandbox', kind: 'Sandbox', text: 'Try it, no signup', icon: Sliders },
            { href: '/console', kind: 'Console', text: 'Run real agents', icon: Boxes },
            { href: '/ledger', kind: 'Ledger', text: 'See the record', icon: FileCheck2 },
            { href: '/compare', kind: 'Compare', text: 'Side-by-side comparisons', icon: GitCompare },
          ].map((c, i) => {
            const Icon = c.icon
            return (
              <li key={c.href} className={`border-hairline ${i % 2 === 0 ? 'border-r' : 'lg:border-r'} ${i < 2 ? 'border-b lg:border-b-0' : ''} ${i === 3 ? 'lg:border-r-0' : ''}`}>
                <Link href={c.href} className="group flex h-full flex-col gap-10 p-6 transition-colors hover:bg-canvas-soft sm:p-8">
                  <Icon className="h-5 w-5 text-ink-mute" aria-hidden="true" />
                  <span>
                    <span className="block font-mono text-micro font-semibold uppercase tracking-[0.14em] text-brand-text">{c.kind}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
                      {c.text}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </PageShell>
  )
}
