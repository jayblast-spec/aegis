import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro, NextStep } from '../components/PageShell'

export const metadata: Metadata = {
  title: 'Thesis — The trust layer every agent will need | Aegis',
  description: 'Not another AI assistant. Why a neutral, portable boundary for every AI agent has to exist, and why the urgency is real.',
  alternates: { canonical: `${SITE_URL}/thesis` },
}

const evidence = [
  {
    stat: '57%',
    body: 'of consumers say data security and privacy would most increase their willingness to trust a personal AI assistant — ahead of transparency (48%) and human oversight (46%).',
    source: 'Zendesk / YouGov, 2026 CX Trends Report',
    href: 'https://www.zendesk.com/newsroom/press-releases/global-survey-reveals-growing-consumer-trust-in-personal-ai-assistants/',
  },
  {
    stat: '+63%',
    body: 'year-over-year rise in consumer demand for AI transparency — yet only 37% of organizations currently explain how their AI reaches a decision.',
    source: 'Zendesk, 2026 CX Trends Report',
    href: 'https://www.zendesk.com/blog/zendesk-insights/expertise/cutting-through-the-noise-how-ai-transparency-is-changing-cx-for-good/',
  },
  {
    stat: 'NIST AI RMF',
    body: 'names transparency, accountability, and human oversight matched to risk as core requirements for trustworthy AI — exactly the properties a delegation boundary is built to enforce.',
    source: 'NIST AI Risk Management Framework',
    href: 'https://www.nist.gov/itl/ai-risk-management-framework',
  },
  {
    stat: '“Unlikely to ever be fully solved”',
    body: 'is how OpenAI describes prompt injection for browser agents — malicious instructions hidden in ordinary web content that can hijack what an agent does next.',
    source: 'OpenAI, hardening ChatGPT Atlas',
    href: 'https://openai.com/index/hardening-atlas-against-prompt-injection/',
  },
]

export default function ThesisPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="Why this has to exist" title="Not another AI assistant. The trust layer every agent will need.">
        <p>
          Aegis is designed to let a person set portable, enforceable boundaries for every AI they use: what it may access and do, spending and sharing limits, when approval is mandatory, and a universal action receipt with a revoke button and a kill switch.
        </p>
      </PageIntro>

      <section>
        <div className="container-page grid gap-12 py-14 md:py-20 lg:grid-cols-12">
          <div className="space-y-5 text-body-lg text-ink-2 lg:col-span-7">
            <p>
              As agents take on more of representing people — across assistants, phones, banks, and everyday apps — someone has to hold that boundary. A platform that also builds the agent has a structural conflict of interest in also being the referee over it. They can ship a better chatbot; they can&rsquo;t credibly own the neutral authority layer across their own rivals.
            </p>
            <p className="text-sm text-ink-mute">
              Today this exists as a working sandbox, not a live integration with any provider — see &ldquo;Modeled for&rdquo; on the <Link href="/" className="link">home page</Link> and the honest capability table in <Link href="/compare" className="link">/compare</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-hairline bg-canvas-soft">
        <div className="container-page py-14 md:py-20">
          <h2 className="font-mono text-micro font-medium uppercase tracking-wider text-ink-mute">The urgency is real</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {evidence.map(e => (
              <li key={e.source} className="card flex flex-col p-6 sm:p-8">
                <p className={e.stat.length > 6 ? 'text-heading-lg text-ink' : 'text-display-md text-brand-text'}>{e.stat}</p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-2">{e.body}</p>
                <a href={e.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1 text-micro text-ink-mute transition-colors hover:text-brand-text">
                  {e.source}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <NextStep href="/platform" label="How it works" title="Four Pillars of Portable Agent Trust" />
    </PageShell>
  )
}
