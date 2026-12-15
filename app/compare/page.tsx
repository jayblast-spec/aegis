import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { comparisons } from '@/lib/compare'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro, Eyebrow } from '../components/PageShell'
import { PlainWords, Faq } from '../components/Explain'

export const metadata: Metadata = {
  title: 'AegisTrust vs. AI Agent Authorization Platforms — Comparisons',
  description:
    'Honest, researched comparisons between AegisTrust, an independent rulebook and approval desk for AI agent actions, and adjacent agent identity and authorization platforms: Auth0 for AI Agents, Permit.io, Cerbos, Descope, and Oso.',
  alternates: { canonical: `${SITE_URL}/compare` },
  openGraph: {
    title: 'AegisTrust vs. AI Agent Authorization Platforms — Comparisons',
    description:
      'Honest comparisons between AegisTrust and adjacent agent identity/authorization platforms: Auth0 for AI Agents, Permit.io, Cerbos, Descope, and Oso.',
    url: `${SITE_URL}/compare`,
    type: 'website',
  },
}

export default function ComparePage() {
  return (
    <PageShell>
      <PageIntro
        eyebrow="Compare"
        title={<>How AegisTrust <span className="accent">relates</span> to what already exists.</>}
        crumb={<><Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span> <span aria-current="page">Compare</span></>}
      >
        <p>
          Good tools already exist for parts of this problem. Each comparison below says plainly where they are stronger, where AegisTrust is different, and where they are <strong className="font-medium text-ink">adjacent alternatives rather than direct substitutes</strong>.
        </p>
      </PageIntro>

      <PlainWords>
        <p>Most of these companies sell building blocks: tools a team of developers uses to add logins and permissions inside their own app. That is powerful, and it takes engineering work.</p>
        <p className="text-ink-mute">AegisTrust is closer to a ready-made rulebook and approval desk. You point the agents you run at it, set the rules in a console, and approve requests yourself or with your team.</p>
      </PlainWords>

      <section className="border-b border-hairline">
        <div className="container-page py-14 md:py-20">
          <Eyebrow>Which is right for you?</Eyebrow>
          <div className="mt-8 grid border-l border-t border-hairline md:grid-cols-2">
            <div className="border-b border-r border-hairline p-6 sm:p-8">
              <h2 className="text-heading-lg font-semibold text-ink">A platform below may suit you better if…</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
                <li>you have developers building login and permissions into your own product</li>
                <li>you need formal compliance certifications for a regulated product</li>
                <li>you need user logins, single sign-on or identity management</li>
              </ul>
            </div>
            <div className="border-b border-r border-hairline p-6 sm:p-8">
              <h2 className="text-heading-lg font-semibold text-ink">AegisTrust may suit you if…</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
                <li>you run AI agents and want one place to set what they may do</li>
                <li>you want people to approve important actions, alone or two at a time</li>
                <li>you want a neutral record of every decision, separate from the AI provider</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-canvas-soft">
        <div className="container-page py-14 md:py-20">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {comparisons.map(c => (
              <li key={c.slug}>
                <Link href={`/compare/${c.slug}`} className="card group flex h-full flex-col gap-3 p-6 transition-shadow duration-200 hover:border-hairline-strong hover:shadow-float sm:p-8">
                  <span className="eyebrow">AegisTrust vs.</span>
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
      <Faq
        items={[
          { q: 'Can I use AegisTrust together with one of these?', a: 'Yes. They answer “who is this and what may they access?”. AegisTrust answers “should this agent take this action right now, and who must approve it?”. The two can sit side by side.' },
          { q: 'How were these comparisons made?', a: 'From each company’s public website and documentation. Each comparison page links the official site so you can check the current details yourself. Product names belong to their owners, and no affiliation is implied.' },
        ]}
      />
    </PageShell>
  )
}
