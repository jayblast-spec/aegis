'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { MobileNav } from './MobileNav'
import { NAV_LINKS, isActivePath } from '../lib/siteNav'

export function AegisLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand text-ink" aria-hidden="true">
        <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.25} />
      </span>
      <span className="text-[19px] font-semibold tracking-[-0.02em] text-ink">Aegis<span className="text-brand-text">Trust</span></span>
      {!compact && <span className="sr-only">Independent trust and delegation</span>}
    </span>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-16 w-full max-w-container items-center justify-between gap-6 px-5 sm:px-6 lg:px-8">
        <Link href="/" aria-label="AegisTrust home" className="rounded-sm">
          <AegisLogo />
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map(l => {
              const active = isActivePath(pathname, l.href)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-sm px-3 py-1.5 text-[15px] font-medium transition-colors ${active ? 'text-brand-text' : 'text-ink-2 hover:text-ink'}`}
                >
                  {l.label}
                </Link>
              )
            })}
          </nav>
          <Link href="/console" className="ml-3 hidden rounded-sm px-3 py-1.5 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink lg:inline-flex">
            Console
          </Link>
          <Link href="/sandbox" className="btn btn-primary btn-sm ml-2 hidden sm:inline-flex">
            Try the sandbox
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  )
}

const FOOTER_COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: 'Product', links: [['/sandbox', 'Sandbox'], ['/console', 'Owner console'], ['/ledger', 'Action Ledger']] },
  { title: 'Learn', links: [['/platform', 'Platform'], ['/thesis', 'Thesis'], ['/neutrality', 'Neutrality']] },
  {
    title: 'Compare',
    links: [['/compare', 'All comparisons'], ['/compare/aegis-vs-auth0-for-ai-agents', 'vs Auth0 for AI Agents'], ['/compare/aegis-vs-permit-io', 'vs Permit.io'], ['/compare/aegis-vs-cerbos', 'vs Cerbos']],
  },
]

export function SiteFooter() {
  const pathname = usePathname()
  return (
    <footer className="border-t border-hairline bg-canvas">
      <div className="frame">
        <div className="grid md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-4 border-b border-hairline px-5 py-10 sm:px-8 md:border-b-0 md:border-r">
            <AegisLogo compact />
            <p className="max-w-xs text-caption text-ink-mute">Independent trust and delegation for AI agents. Every action is checked against your rules: approvals by one or more people, optional spending limits, and a kill switch.</p>
          </div>
          {FOOTER_COLUMNS.map((col, i) => (
            <div key={col.title} className={`px-5 py-10 sm:px-8 ${i < FOOTER_COLUMNS.length - 1 ? 'border-b border-hairline md:border-b-0 md:border-r' : ''}`}>
              <h2 className="font-mono text-micro font-semibold uppercase tracking-[0.14em] text-ink">{col.title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map(([href, label]) => {
                  const active = pathname === href
                  return (
                    <li key={href}>
                      <Link href={href} aria-current={active ? 'page' : undefined} className={`transition-colors hover:text-ink ${active ? 'font-medium text-brand-text' : 'text-ink-2'}`}>
                        {label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3 border-t border-hairline px-5 py-5 font-mono text-micro text-ink-mute sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>Independent trust &amp; delegation.</span>
          <span>© 2026 AegisTrust</span>
          <span>Rules first. Then action.</span>
        </div>
        <p className="border-t border-hairline px-5 py-4 text-micro text-ink-mute sm:px-8">AegisTrust is independent. Product and company names on this site belong to their owners; no affiliation is implied.</p>
      </div>
    </footer>
  )
}
