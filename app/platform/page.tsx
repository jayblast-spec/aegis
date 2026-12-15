import type { Metadata } from 'next'
import { Check, DollarSign, Layers, Power, ShieldCheck, UserCheck } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro, NextStep } from '../components/PageShell'

export const metadata: Metadata = {
  title: 'Platform — Four Pillars of Portable Agent Trust | Aegis',
  description: 'The interface model for safely delegating authority to autonomous AI across competing tech ecosystems.',
  alternates: { canonical: `${SITE_URL}/platform` },
}

const pillars = [
  { icon: ShieldCheck, title: 'Access & Action Governance', body: 'Granular scope isolation. Specify exactly what APIs, files, and channels an agent can touch — regardless of which model runs it.', points: ['Scope isolation per vendor', 'Boundary defined before access'] },
  { icon: DollarSign, title: 'Spending & Time Caps', body: 'Rate limits, balance ceilings, and auto-expiring temporary delegation passes to stop runaway agent spending before it happens.', points: ['Daily / per-transaction caps', 'Auto-expiring access windows'] },
  { icon: UserCheck, title: 'Mandatory Approvals', body: 'Configurable human-in-the-loop triggers that force explicit sign-off for high-risk actions, transfers, or sensitive data exports.', points: ['Manual approval popups', 'Risk-based step-ups'] },
  { icon: Power, title: 'One-Click Kill Switch', body: 'One click revokes an agent’s API key on the server; its very next enforcement call is blocked, and any approval it was waiting on is cancelled.', points: ['Single-click revoke', 'Visible, timestamped action log'] },
]

export default function PlatformPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="System architecture" icon={<Layers className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />} title="Four Pillars of Portable Agent Trust">
        <p>The interface model for safely delegating authority to autonomous AI across competing tech ecosystems.</p>
      </PageIntro>

      <section>
        <div className="container-page py-14 md:py-20">
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {pillars.map((p, i) => {
              const Icon = p.icon
              return (
                <li key={p.title} className="card flex flex-col p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-md border border-hairline bg-canvas-soft text-ink" aria-hidden="true">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-micro text-ink-mute">0{i + 1}</span>
                  </div>
                  <h2 className="mt-6 text-heading-lg text-ink">{p.title}</h2>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-mute">{p.body}</p>
                  <ul className="mt-6 space-y-2 border-t border-hairline pt-5 text-caption text-ink-2">
                    {p.points.map(pt => (
                      <li key={pt} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand-text" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <NextStep href="/sandbox" label="Try it" title="Interactive Agent Governance Sandbox" />
    </PageShell>
  )
}
