import type { Metadata } from 'next'
import Link from 'next/link'
import { GitCompare, Globe, Power, Scale, ShieldAlert, User } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro } from '../components/PageShell'

export const metadata: Metadata = {
  title: 'Neutrality — The trust protocol agents will need | Aegis',
  description: 'Platforms build the intelligence; people keep the authority. Why the boundary over AI agents has to be neutral and portable.',
  alternates: { canonical: `${SITE_URL}/neutrality` },
}

const rows = [
  { vector: 'Cross-rival portability', icon: Globe, silo: 'Locked to internal ecosystem', os: 'Restricted to native OS APIs', aegis: 'Designed to be model-agnostic' },
  { vector: 'Who defines the boundary', icon: User, silo: 'Vendor-defined defaults', os: 'Platform-defined defaults', aegis: 'The person delegating, by design' },
  { vector: 'Conflict of interest', icon: Scale, silo: 'Referees its own agent', os: 'Referees its own ecosystem', aegis: 'Not a model vendor itself' },
  { vector: 'Revocation scope', icon: Power, silo: 'Per-vendor only', os: 'Per-OS only', aegis: 'Intended to span providers' },
]

export default function NeutralityPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="The Aegis protocol · future vision" icon={<ShieldAlert className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />} title="The trust protocol agents will need.">
        <p>Aegis imagines a future where every agent carries a human-readable mandate, receives only time-bound authority, emits a signed receipt, and can be revoked everywhere at once. Platforms build the intelligence; people keep the authority.</p>
      </PageIntro>

      <section>
        <div className="container-page py-14 md:py-20">
          <div className="card overflow-x-auto shadow-lift">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">Governance vectors compared across tech silos, big tech operating systems and the Aegis concept</caption>
              <thead>
                <tr className="border-b border-hairline bg-canvas-soft font-mono text-micro uppercase text-ink-mute">
                  <th scope="col" className="px-5 py-4 font-medium">Governance vector</th>
                  <th scope="col" className="px-5 py-4 font-medium">OpenAI / tech silos</th>
                  <th scope="col" className="px-5 py-4 font-medium">Big tech OS (Apple/Google)</th>
                  <th scope="col" className="bg-brand-tint px-5 py-4 font-semibold text-brand-text">Aegis model (concept)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {rows.map(r => {
                  const Icon = r.icon
                  return (
                    <tr key={r.vector}>
                      <th scope="row" className="px-5 py-4 font-medium text-ink">
                        <span className="flex items-center gap-2">
                          <Icon className="h-4 w-4 shrink-0 text-ink-mute" aria-hidden="true" />
                          {r.vector}
                        </span>
                      </th>
                      <td className="px-5 py-4 text-ink-mute">{r.silo}</td>
                      <td className="px-5 py-4 text-ink-mute">{r.os}</td>
                      <td className="bg-brand-tint px-5 py-4 font-medium text-brand-text">{r.aegis}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-center font-mono text-micro text-ink-mute">This table describes design intent for this concept, not certified or audited capabilities of any listed company&rsquo;s products.</p>
        </div>
      </section>

      <section className="border-t border-hairline bg-canvas-soft">
        <div className="container-page py-16 text-center md:py-24">
          <h2 className="mx-auto max-w-3xl text-display-md text-ink md:text-display-lg">See how Aegis compares to what exists today</h2>
          <p className="mx-auto mt-5 max-w-2xl text-base text-ink-mute">Real platforms already solve pieces of this problem for engineering teams. Read honest, researched comparisons before assuming this replaces them.</p>
          <Link href="/compare" className="btn btn-primary btn-lg mt-8">
            <GitCompare className="h-5 w-5" aria-hidden="true" />
            Compare Aegis to real platforms
          </Link>
        </div>
      </section>
    </PageShell>
  )
}
