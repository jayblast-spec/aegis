import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { SiteHeader, SiteFooter } from './SiteChrome'

/** Header + main + footer frame shared by every marketing and app page. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:text-white">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

export function Eyebrow({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <span className="eyebrow">
      {icon ?? <span className="eyebrow-dot" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}

/** Page opening band: eyebrow, H1 and lead copy. */
export function PageIntro({ eyebrow, icon, title, children, crumb }: { eyebrow: string; icon?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; crumb?: React.ReactNode }) {
  return (
    <section className="border-b border-hairline bg-canvas">
      <div className="container-page py-14 md:py-20">
        {crumb && <nav aria-label="Breadcrumb" className="mb-6 text-caption text-ink-mute">{crumb}</nav>}
        <Eyebrow icon={icon}>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-4xl text-display-lg text-ink md:text-display-xl">{title}</h1>
        {children && <div className="mt-5 max-w-3xl space-y-4 text-body-lg text-ink-mute">{children}</div>}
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
            <span className="block font-mono text-micro uppercase tracking-wide text-ink-mute">{label}</span>
            <span className="mt-1 block text-heading-lg text-ink">{title}</span>
          </span>
          <span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-brand-text sm:mt-0">
            Continue <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  )
}
