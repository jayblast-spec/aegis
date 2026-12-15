import type { Metadata } from 'next'
import Link from 'next/link'
import { GitCompare, Globe, Power, Scale, User } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro } from '../components/PageShell'
import { PlainWords, Faq } from '../components/Explain'

export const metadata: Metadata = {
  title: 'Neutrality — The trust protocol agents will need | AegisTrust',
  description: 'Platforms build the intelligence; people keep the authority. Why the boundary over AI agents has to be neutral and portable.',
  alternates: { canonical: `${SITE_URL}/neutrality` },
}

const rows = [
  { vector: 'Cross-rival portability', icon: Globe, silo: 'Locked to internal ecosystem', os: 'Restricted to native OS APIs', aegis: 'Designed to be model-agnostic', plain: 'Your rules work the same whichever company made the agent.' },
  { vector: 'Who defines the boundary', icon: User, silo: 'Vendor-defined defaults', os: 'Platform-defined defaults', aegis: 'The person delegating, by design', plain: 'You set the limits, not the company selling the AI.' },
  { vector: 'Conflict of interest', icon: Scale, silo: 'Referees its own agent', os: 'Referees its own ecosystem', aegis: 'Not a model vendor itself', plain: 'AegisTrust sells no AI model, so it has no reason to let any agent do more.' },
  { vector: 'Revocation scope', icon: Power, silo: 'Per-vendor only', os: 'Per-OS only', aegis: 'Intended to span providers', plain: 'One switch to stop agents, instead of one per company.' },
]

export default function NeutralityPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="Neutrality" title={<>Platforms build the intelligence. <span className="accent">People</span> keep the authority.</>}>
        <p>Why the rules over AI agents should belong to the people who use them, and work the same across every company that makes them.</p>
      </PageIntro>

      <PlainWords>
        <p>In a football match, the team that is playing does not also get to be the referee. That would not be fair, however honest the team is.</p>
        <p className="text-ink-mute">Today, each AI company is the referee over its own agent. AegisTrust is the neutral referee instead: it makes no AI of its own, applies your rules to every agent you connect, and keeps one record of what they all did.</p>
      </PlainWords>

      <section>
        <div className="container-page py-14 md:py-20">
          <div className="card overflow-x-auto shadow-lift">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">Governance vectors compared across tech silos, big tech operating systems and the AegisTrust concept</caption>
              <thead>
                <tr className="border-b border-hairline bg-canvas-soft font-mono text-micro uppercase text-ink-mute">
                  <th scope="col" className="px-5 py-4 font-medium">Governance vector</th>
                  <th scope="col" className="px-5 py-4 font-medium">OpenAI / tech silos</th>
                  <th scope="col" className="px-5 py-4 font-medium">Big tech OS (Apple/Google)</th>
                  <th scope="col" className="bg-brand-tint px-5 py-4 font-semibold text-brand-text">AegisTrust</th>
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
                        <span className="mt-1 block text-caption font-normal text-ink-mute">{r.plain}</span>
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
          <p className="mt-6 text-center font-mono text-micro text-ink-mute">This table compares general approaches, not certified capabilities of any listed company&rsquo;s products.</p>
        </div>
      </section>

      <Faq
        items={[
          { q: 'Is AegisTrust against the big AI companies?', a: 'No. Their agents can be excellent. Neutrality simply means the rules sit with the person or organisation using the agent, and stay the same if they switch provider or use several.' },
          { q: 'Which agents can AegisTrust govern?', a: 'Any agent that can make a web request. Whoever builds or runs it adds one step: ask AegisTrust before acting. From then on, your rules apply to it like every other agent you connect.' },
        ]}
      />

      <section className="border-t border-hairline bg-canvas-soft">
        <div className="container-page py-16 text-center md:py-24">
          <h2 className="mx-auto max-w-3xl text-display-md text-ink md:text-display-lg">See how AegisTrust compares to what exists today</h2>
          <p className="mx-auto mt-5 max-w-2xl text-base text-ink-mute">Real platforms already solve pieces of this problem for engineering teams. Read honest, researched comparisons before assuming this replaces them.</p>
          <Link href="/compare" className="btn btn-primary btn-lg mt-8">
            <GitCompare className="h-5 w-5" aria-hidden="true" />
            Compare AegisTrust to real platforms
          </Link>
        </div>
      </section>
    </PageShell>
  )
}
