import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Info } from 'lucide-react'
import { comparisons, getComparison } from '@/lib/compare'
import { SITE_URL } from '@/lib/site'
import { jsonLd } from '@/lib/jsonLd'
import { PageShell, PageIntro } from '../../components/PageShell'

export function generateStaticParams() {
  return comparisons.map(c => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const c = getComparison(slug)
  if (!c) return {}
  const title = `AegisTrust vs. ${c.name}: Honest Comparison (2026)`
  const description = `How AegisTrust, the independent rulebook and approval desk for AI agent actions, compares to ${c.name} on use case, features, pricing, and ease of use.`
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/compare/${c.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/compare/${c.slug}`, type: 'article' },
    twitter: { card: 'summary', title, description },
  }
}

const sectionTitle = 'text-display-md text-ink mb-6'

export default async function ComparisonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = getComparison(slug)
  if (!c) return notFound()
  const related = comparisons.filter(x => x.slug !== c.slug).slice(0, 3)

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'AegisTrust',
    description: 'Independent trust and delegation for AI agents: every action is allowed, held for approval, or blocked by the owner’s rules.',
    brand: { '@type': 'Brand', name: 'AegisTrust' },
  }
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Compare', item: `${SITE_URL}/compare` },
      { '@type': 'ListItem', position: 3, name: `AegisTrust vs. ${c.name}`, item: `${SITE_URL}/compare/${c.slug}` },
    ],
  }

  const extraRows = [
    { label: 'Pricing approach', aegis: c.pricingAegis, other: c.pricingOther },
    { label: 'Free option', aegis: c.freeAegis, other: c.freeOther },
    { label: 'Speed to first value', aegis: c.speedAegis, other: c.speedOther },
    { label: 'Accuracy / precision', aegis: c.accuracyAegis, other: c.accuracyOther },
    { label: 'Ease of use', aegis: c.easeAegis, other: c.easeOther },
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd) }} />
      <PageShell>
        <PageIntro
          eyebrow={c.category}
          title={`AegisTrust vs. ${c.name}`}
          crumb={
            <>
              <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span> <Link href="/compare" className="hover:text-ink">Compare</Link> <span aria-hidden="true">/</span> <span aria-current="page">AegisTrust vs. {c.name}</span>
            </>
          }
        >
          <p>{c.oneLiner}</p>
          <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-brand-tint p-4 text-sm text-ink-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
            <span>{c.name} and AegisTrust overlap but focus on different jobs. AegisTrust is a live enforcement API: before an agent acts, it calls AegisTrust and the action is allowed, held for human approval, or blocked on the server.</span>
          </div>
        </PageIntro>

        <div className="container-page max-w-5xl space-y-16 py-14 md:py-20">
          <section>
            <h2 className={sectionTitle}>Core use case</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="card p-6">
                <h3 className="mb-2 font-mono text-micro font-semibold text-brand-text">AEGISTRUST</h3>
                <p className="text-sm leading-relaxed text-ink-2">{c.useCaseAegis}</p>
              </div>
              <div className="card p-6">
                <h3 className="mb-2 font-mono text-micro font-semibold text-ink-mute">{c.name.toUpperCase()}</h3>
                <p className="text-sm leading-relaxed text-ink-2">{c.useCaseOther}</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className={sectionTitle}>Side-by-side</h2>
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-hairline bg-canvas-soft font-mono text-micro uppercase text-ink-mute">
                    <th scope="col" className="px-5 py-4 font-medium">Dimension</th>
                    <th scope="col" className="px-5 py-4 font-semibold text-brand-text">AegisTrust</th>
                    <th scope="col" className="px-5 py-4 font-medium">{c.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {[...c.rows.map(r => ({ label: r.label, aegis: r.aegis, other: r.other })), ...extraRows].map(r => (
                    <tr key={r.label} className="align-top">
                      <th scope="row" className="whitespace-nowrap px-5 py-4 font-medium text-ink">{r.label}</th>
                      <td className="px-5 py-4 text-ink-2">{r.aegis}</td>
                      <td className="px-5 py-4 text-ink-mute">{r.other}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className={sectionTitle}>Pros &amp; cons</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { title: 'AegisTrust: strengths', items: c.prosAegis, pro: true },
                { title: 'AegisTrust: limits', items: c.consAegis, pro: false },
                { title: `${c.name}: strengths`, items: c.prosOther, pro: true },
                { title: `${c.name}: limits`, items: c.consOther, pro: false },
              ].map(block => (
                <div key={block.title} className="card p-6">
                  <h3 className={`mb-3 text-sm font-semibold ${block.pro ? 'text-brand-text' : 'text-rose-700'}`}>{block.title}</h3>
                  <ul className="space-y-2 text-sm text-ink-2">
                    {block.items.map(p => (
                      <li key={p} className="flex gap-2">
                        <span className={block.pro ? 'text-brand-text' : 'text-rose-700'} aria-hidden="true">{block.pro ? '+' : '–'}</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className={sectionTitle}>Verdict</h2>
            <div className="rounded-lg border border-emerald-200 bg-brand-tint p-6 text-[15px] leading-relaxed text-ink">{c.verdict}</div>
          </section>

          <section>
            <h2 className={sectionTitle}>FAQ</h2>
            <div className="card divide-y divide-hairline">
              {c.faqs.map(f => (
                <div className="p-6" key={f.q}>
                  <h3 className="mb-2 text-sm font-semibold text-ink">{f.q}</h3>
                  <p className="text-sm leading-relaxed text-ink-mute">{f.a}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className={sectionTitle}>Other comparisons</h2>
            <div className="flex flex-wrap gap-3">
              {related.map(r => (
                <Link key={r.slug} href={`/compare/${r.slug}`} className="btn btn-secondary">
                  AegisTrust vs. {r.name} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
              <Link href="/compare" className="btn btn-primary">
                All comparisons <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <p className="text-micro text-ink-mute">
            Sourced from {c.name}&rsquo;s official site (<a href={c.officialUrl} target="_blank" rel="noopener noreferrer nofollow" className="link font-normal">{c.officialUrl}</a>) as of research time. Verify current features and pricing directly with {c.name} before making a decision.
          </p>
        </div>
      </PageShell>
    </>
  )
}
