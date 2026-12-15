import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Info } from 'lucide-react'
import { comparisons } from '@/lib/compare'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro } from '../components/PageShell'

export const metadata: Metadata = {
  title: 'Aegis vs. AI Agent Authorization Platforms — Comparisons',
  description:
    'Honest, researched comparisons between Aegis, a concept delegation card for personal AI agents, and adjacent agent identity and authorization platforms: Auth0 for AI Agents, Permit.io, Cerbos, Descope, and Oso.',
  alternates: { canonical: `${SITE_URL}/compare` },
  openGraph: {
    title: 'Aegis vs. AI Agent Authorization Platforms — Comparisons',
    description:
      'Honest comparisons between Aegis and adjacent agent identity/authorization platforms: Auth0 for AI Agents, Permit.io, Cerbos, Descope, and Oso.',
    url: `${SITE_URL}/compare`,
    type: 'website',
  },
}

export default function ComparePage() {
  return (
    <PageShell>
      <PageIntro
        eyebrow="Honest comparisons"
        title="How Aegis relates to agent identity & authorization platforms."
        crumb={<><Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span> <span aria-current="page">Compare</span></>}
      >
        <p>
          Aegis is a concept: a visible, revocable delegation card an individual uses to bound one AI agent&rsquo;s authority. The platforms below solve an adjacent but different problem — identity, policy, and enforcement infrastructure that engineering teams build into products. These are <strong className="font-medium text-ink">adjacent alternatives, not necessarily direct substitutes</strong>, and each comparison says so explicitly.
        </p>
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>Aegis does not implement cryptographic signing, encryption, or immutable logging. Every comparison below states this plainly rather than overselling it.</span>
        </div>
      </PageIntro>

      <section className="bg-canvas-soft">
        <div className="container-page py-14 md:py-20">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {comparisons.map(c => (
              <li key={c.slug}>
                <Link href={`/compare/${c.slug}`} className="card group flex h-full flex-col gap-3 p-6 transition-shadow duration-200 hover:border-hairline-strong hover:shadow-float sm:p-8">
                  <span className="font-mono text-micro uppercase tracking-wider text-ink-mute">Aegis vs.</span>
                  <h2 className="text-display-md text-ink">{c.name}</h2>
                  <p className="flex-1 text-sm text-ink-mute">{c.category}</p>
                  <span className="mt-2 flex items-center gap-2 text-sm font-medium text-brand-text">
                    Read comparison <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PageShell>
  )
}
