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
      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-2">
          <span className="text-[17px] font-semibold tracking-[0.08em] text-ink">AEGIS</span>
          {!compact && (
            <span className="rounded-full border border-hairline bg-canvas-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-ink-mute">Protocol</span>
          )}
        </span>
        {!compact && <span className="mt-1 hidden text-[11px] text-ink-mute sm:block">Independent Trust &amp; Delegation</span>}
      </span>
    </span>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline bg-canvas/90 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/80">
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Aegis home" className="rounded-sm">
            <AegisLogo />
          </Link>
          <div className="hidden items-center gap-2 rounded-full border border-hairline bg-canvas px-2.5 py-1 text-micro xl:flex">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
            </span>
            <span className="font-mono text-ink-mute">
              SANDBOX: <span className="font-semibold text-brand-text">LIVE</span>
            </span>
          </div>
        </div>
        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map(l => {
            const active = isActivePath(pathname, l.href)
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-sm px-2.5 py-1.5 text-sm transition-colors lg:px-3 ${active ? 'bg-brand-tint font-medium text-brand-text' : 'text-ink-mute hover:bg-canvas-soft hover:text-ink'}`}
              >
                {l.label}
              </Link>
            )
          })}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/sandbox" className="btn btn-primary btn-sm hidden sm:inline-flex">
            Try the Sandbox
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  const pathname = usePathname()
  const footLink = (href: string, label: string) => {
    const active = isActivePath(pathname, href)
    return (
      <li key={href}>
        <Link href={href} aria-current={active ? 'page' : undefined} className={`transition-colors hover:text-ink ${active ? 'font-medium text-brand-text' : ''}`}>
          {label}
        </Link>
      </li>
    )
  }
  return (
    <footer className="border-t border-hairline bg-canvas">
      <div className="container-page py-16">
        <div className="grid gap-10 border-b border-hairline pb-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2 md:pr-8">
            <AegisLogo compact />
            <p className="max-w-sm text-caption text-ink-mute">The neutral, portable trust and delegation layer enforcing spending caps, scope isolation, and universal kill switches for AI agents.</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {[
                { label: 'App Store', slug: 'apple', color: '171717' },
                { label: 'Google Play', slug: 'googleplay', color: null },
              ].map(v => (
                <span key={v.label} aria-disabled="true" className="flex cursor-not-allowed items-center gap-2 rounded-sm border border-hairline bg-canvas-soft px-3 py-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://cdn.simpleicons.org/${v.slug}${v.color ? '/' + v.color : ''}`} alt="" className="h-4 w-4 opacity-70" />
                  <span className="flex flex-col leading-tight">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-ink-mute">Coming soon</span>
                    <span className="text-micro font-medium text-ink">{v.label}</span>
                  </span>
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <h2 className="font-mono text-micro uppercase tracking-wider text-ink-mute">Platform</h2>
            <ul className="space-y-2 text-caption text-ink-mute">
              {footLink('/platform', 'Access Governance')}
              {footLink('/thesis', 'The Thesis')}
              {footLink('/sandbox', 'Policy Simulator')}
              {footLink('/ledger', 'Universal Receipt')}
              {footLink('/neutrality', 'Rival Neutrality')}
            </ul>
          </div>
          <div className="space-y-3">
            <h2 className="font-mono text-micro uppercase tracking-wider text-ink-mute">Governance</h2>
            <ul className="space-y-2 text-caption text-ink-mute">
              {footLink('/compare', 'Compare to Real Platforms')}
              {footLink('/console', 'Owner console')}
            </ul>
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-micro text-ink-mute sm:flex-row">
          <span>© 2026 Aegis. All rights reserved.</span>
          <span className="text-center">Aegis is an independent, conceptual trust layer. All AI and platform trademarks belong to their respective owners.</span>
          <span className="uppercase tracking-wider">Early-stage protocol design</span>
        </div>
      </div>
    </footer>
  )
}
