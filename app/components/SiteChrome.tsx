'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { MobileNav } from './MobileNav'
import { AudienceToggle } from './AudienceToggle'
import { DEVELOPER_EXTRA, EVERYONE_NAV, NAV_LINKS, isActivePath, type NavLink } from '../lib/siteNav'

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

function NavItems({ links, className }: { links: NavLink[]; className: string }) {
  const pathname = usePathname()
  return (
    <>
      {links.map(link => {
        const active = isActivePath(pathname, link.href)
        return (
          <Link
            key={`${className}-${link.href}`}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`${className} rounded-sm px-3 py-2 text-[15px] font-medium transition-colors ${active ? 'text-brand-text' : 'text-ink-2 hover:text-ink'}`}
          >
            {link.label}
          </Link>
        )
      })}
    </>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline bg-canvas">
      <div className="mx-auto flex min-h-16 w-full max-w-container flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-2 sm:px-6 lg:px-8">
        <Link href="/" aria-label="AegisTrust home" className="rounded-sm py-1">
          <AegisLogo />
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-1">
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            <NavItems links={EVERYONE_NAV} className="for-everyone" />
            <NavItems links={NAV_LINKS} className="for-developers" />
            <NavItems links={DEVELOPER_EXTRA} className="for-developers" />
          </nav>
          <AudienceToggle />
          <Link href="/sandbox" className="btn btn-primary btn-sm for-everyone ml-1 hidden min-h-11 sm:inline-flex">
            Try it free
          </Link>
          <Link href="/sandbox" className="btn btn-primary btn-sm for-developers ml-1 hidden sm:inline-flex">
            Try the sandbox
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  )
}

const EVERYONE_FOOTER: { title: string; links: [string, string][] }[] = [
  { title: 'Product', links: [['/sandbox', 'Try it'], ['/connect', 'Connect AI'], ['/console', 'My rules'], ['/ledger', 'History']] },
  { title: 'Learn', links: [['/platform', 'How it works'], ['/guides', 'Guides'], ['/#faq', 'Common questions']] },
]

const DEVELOPER_FOOTER: { title: string; links: [string, string][] }[] = [
  { title: 'Product', links: [['/sandbox', 'Sandbox'], ['/connect', 'Connect AI'], ['/console', 'Owner console'], ['/ledger', 'Action Ledger'], ['/test', 'Live test']] },
  { title: 'Learn', links: [['/platform', 'Platform'], ['/thesis', 'Thesis'], ['/neutrality', 'Neutrality'], ['/guides', 'Guides']] },
  {
    title: 'Compare',
    links: [['/compare', 'All comparisons'], ['/compare/aegis-vs-auth0-for-ai-agents', 'vs Auth0 for AI Agents'], ['/compare/aegis-vs-permit-io', 'vs Permit.io'], ['/compare/aegis-vs-cerbos', 'vs Cerbos']],
  },
]

function FooterColumns({ columns, className }: { columns: { title: string; links: [string, string][] }[]; className: string }) {
  const pathname = usePathname()
  return (
    <>
      {columns.map(col => (
        <div key={`${className}-${col.title}`} className={`${className} px-5 py-10 sm:px-8`}>
          <h2 className="font-mono text-micro font-semibold uppercase tracking-[0.14em] text-ink">{col.title}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {col.links.map(([href, label]) => {
              const active = pathname === href
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? 'page' : undefined} className={`inline-flex min-h-11 items-center transition-colors hover:text-ink ${active ? 'font-medium text-brand-text' : 'text-ink-2'}`}>
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-canvas">
      <div className="frame">
        <div className="grid md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4 border-b border-hairline px-5 py-10 sm:px-8 md:border-b-0 md:border-r">
            <AegisLogo compact />
            <p className="for-everyone max-w-xs text-caption text-ink-mute">You decide what a connected assistant is allowed to do. Ask before spending, or never share a customer list. Turn it off when you want.</p>
            <p className="for-developers max-w-xs text-caption text-ink-mute">Independent trust and delegation for AI agents. Every action is checked against your rules: approvals by one or more people, optional spending limits, and a kill switch.</p>
            <AudienceToggle />
          </div>
          <FooterColumns columns={EVERYONE_FOOTER} className="for-everyone" />
          <FooterColumns columns={DEVELOPER_FOOTER} className="for-developers" />
        </div>
        <div className="flex flex-col gap-3 border-t border-hairline px-5 py-5 font-mono text-micro text-ink-mute sm:px-8 md:flex-row md:items-center md:justify-between">
          <span className="for-everyone">You set the rules. Then it can act.</span>
          <span className="for-developers">Rules first. Then action.</span>
          <span>© 2026 AegisTrust</span>
        </div>
        <p className="border-t border-hairline px-5 py-4 text-micro leading-relaxed text-ink-mute sm:px-8">
          AegisTrust is independent, and this is an early build. It has not been externally audited. Product and company names on this site belong to their owners. No affiliation is implied.
        </p>
      </div>
    </footer>
  )
}
