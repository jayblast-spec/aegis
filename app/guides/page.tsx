import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro } from '../components/PageShell'
import { GUIDES } from './guides'

export const metadata: Metadata = {
  title: 'Guides: everyday rules for AI assistants | AegisTrust',
  description: 'Short guides on stopping unasked spending, an approval checklist for a small business, and scam emails that try to push an assistant into sending data.',
  alternates: { canonical: `${SITE_URL}/guides` },
}

export default function GuidesPage() {
  return (
    <PageShell>
      <PageIntro
        eyebrow="Guides"
        title={<>Plain answers for <span className="accent">everyday</span> rules.</>}
        crumb={<><Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span> <span aria-current="page">Guides</span></>}
      >
        <p>
          These pages are for people who want an assistant to draft, schedule, or pay, and want a say before it goes too far. They link into the practice room. No sign-up.
        </p>
        <p>
          AegisTrust protects apps and assistants that connect to it, such as FloodOS. It does not control ChatGPT or Gemini on its own. This is an early build and has not been externally audited.
        </p>
      </PageIntro>
      <section>
        <ul className="grid border-t border-hairline md:grid-cols-3">
          {GUIDES.map(guide => (
            <li key={guide.slug} className="border-b border-hairline md:border-r">
              <Link href={`/guides/${guide.slug}`} className="flex h-full flex-col gap-4 p-6 transition-colors hover:bg-canvas-soft sm:p-8">
                <h2 className="text-heading-lg font-semibold text-ink">{guide.title}</h2>
                <p className="flex-1 text-sm leading-relaxed text-ink-mute">{guide.description}</p>
                <span className="text-sm font-medium text-brand-text">Read the guide</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  )
}
