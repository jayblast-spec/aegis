import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { SiteHeader, SiteFooter } from './SiteChrome'

/** Header + framed centre column + footer, shared by every marketing and app page. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:text-white">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="frame flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

/**
 * Section label. `icon` is accepted for older call sites but no longer drawn:
 * labels are plain green monospace capitals.
 */
export function Eyebrow({ children }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return <span className="eyebrow">{children}</span>
}

/** Label row: green label on the left, an optional quiet link on the right. */
export function SectionLabel({ children, href, linkLabel, external = false }: { children: React.ReactNode; href?: string; linkLabel?: string; external?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Eyebrow>{children}</Eyebrow>
      {href && linkLabel && (
        <Link href={href} className="eyebrow-link">
          {linkLabel}
          {external ? <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        </Link>
      )}
    </div>
  )
}

/** Page opening band: label, H1 and lead copy. */
export function PageIntro({ eyebrow, title, children, crumb }: { eyebrow: string; icon?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; crumb?: React.ReactNode }) {
  return (
    <section className="border-b border-hairline bg-canvas">
      <div className="container-page py-16 md:py-24">
        {crumb && <nav aria-label="Breadcrumb" className="mb-8 font-mono text-micro text-ink-mute">{crumb}</nav>}
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-4xl text-display-lg text-ink md:text-display-xl">{title}</h1>
        {children && <div className="mt-6 max-w-3xl space-y-4 text-body-lg text-ink-mute">{children}</div>}
      </div>
    </section>
  )
}

/** Quiet link to the next page in the reading order. */
export function NextStep({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <section className="border-t border-hairline bg-canvas-soft">
      <div className="container-page py-10">
        <Link href={href} className="group flex flex-col gap-1 rounded-lg sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="eyebrow">{label}</span>
            <span className="mt-2 block text-heading-lg text-ink">{title}</span>
          </span>
          <span className="mt-3 inline-flex items-center gap-2 font-mono text-sm font-medium text-brand-text sm:mt-0">
            Continue <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  )
}
