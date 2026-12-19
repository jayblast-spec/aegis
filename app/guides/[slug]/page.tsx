import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SITE_URL } from '@/lib/site'
import { jsonLd } from '@/lib/jsonLd'
import { PageShell, PageIntro } from '../../components/PageShell'
import { GUIDES, getGuide } from '../guides'

export function generateStaticParams() {
  return GUIDES.map(guide => ({ slug: guide.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const guide = getGuide(slug)
  if (!guide) return {}
  return {
    title: `${guide.title} | AegisTrust`,
    description: guide.description,
    alternates: { canonical: `${SITE_URL}/guides/${guide.slug}` },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: `${SITE_URL}/guides/${guide.slug}`,
      type: 'article',
    },
  }
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const guide = getGuide(slug)
  if (!guide) notFound()
  const others = GUIDES.filter(item => item.slug !== guide.slug)
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    author: { '@type': 'Organization', name: 'AegisTrust' },
    mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
  }

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleLd) }} />
      <PageIntro
        eyebrow="Guide"
        title={guide.title}
        crumb={
          <>
            <Link href="/" className="hover:text-ink">Home</Link>
            <span aria-hidden="true"> / </span>
            <Link href="/guides" className="hover:text-ink">Guides</Link>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{guide.title}</span>
          </>
        }
      >
        <p>{guide.description}</p>
      </PageIntro>
      <article className="border-b border-hairline">
        <div className="container-page max-w-3xl space-y-10 py-12 md:py-16">
          {guide.sections.map(section => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-heading-lg font-semibold text-ink">{section.heading}</h2>
              {section.paragraphs.map(paragraph => (
                <p key={paragraph} className="text-base leading-relaxed text-ink-2">{paragraph}</p>
              ))}
            </section>
          ))}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/sandbox?scenario=${guide.scenario}`} className="btn btn-primary btn-lg min-h-11 w-full sm:w-auto">
              {guide.scenarioLabel}
            </Link>
            <Link href="/console" className="btn btn-secondary btn-lg min-h-11 w-full sm:w-auto">
              Save my own rules
            </Link>
            <Link href="/connect" className="btn btn-secondary btn-lg min-h-11 w-full sm:w-auto">
              Connect AI
            </Link>
          </div>
          <p className="text-sm text-ink-mute">
            AegisTrust is an early build and has not been externally audited. The practice room uses sample assistants. It does not connect to ChatGPT or Gemini by itself.
          </p>
        </div>
      </article>
      <section>
        <div className="container-page py-12">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-text">More guides</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {others.map(item => (
              <li key={item.slug}>
                <Link href={`/guides/${item.slug}`} className="block rounded-md border border-hairline p-4 text-sm font-medium text-ink hover:bg-canvas-soft">
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PageShell>
  )
}
