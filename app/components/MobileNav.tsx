'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { DEVELOPER_EXTRA, EVERYONE_NAV, NAV_LINKS, isActivePath, type NavLink } from '../lib/siteNav'
import { AudienceToggle } from './AudienceToggle'

function MenuLinks({ links, className, onNavigate }: { links: NavLink[]; className: string; onNavigate: () => void }) {
  const pathname = usePathname()
  return (
    <>
      {links.map(link => {
        const active = isActivePath(pathname, link.href)
        return (
          <Link
            key={`${className}-${link.href}`}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`${className} min-h-11 rounded-sm px-3 py-3 text-[15px] transition-colors ${active ? 'bg-brand-tint font-medium text-brand-text' : 'text-ink hover:bg-canvas-soft'}`}
          >
            {link.label}
          </Link>
        )
      })}
    </>
  )
}

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setIsOpen(false)
  }, [pathname])
  useEffect(() => {
    if (!isOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-11 w-11 items-center justify-center rounded-sm border border-hairline text-ink transition-colors hover:bg-canvas-soft lg:hidden"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {isOpen && (
        <div id="mobile-menu" className="menu-enter absolute left-0 right-0 top-full border-b border-hairline bg-canvas shadow-float lg:hidden">
          <nav aria-label="Mobile" className="container-page flex flex-col gap-1 py-3">
            <AudienceToggle className="mb-2 flex w-full" />
            <MenuLinks links={EVERYONE_NAV} className="for-everyone" onNavigate={() => setIsOpen(false)} />
            <MenuLinks links={NAV_LINKS} className="for-developers" onNavigate={() => setIsOpen(false)} />
            <MenuLinks links={DEVELOPER_EXTRA} className="for-developers" onNavigate={() => setIsOpen(false)} />
            <Link href="/sandbox" onClick={() => setIsOpen(false)} className="btn btn-primary for-everyone mt-2 min-h-11 sm:hidden">
              Try it free, no sign-up
            </Link>
            <Link href="/sandbox" onClick={() => setIsOpen(false)} className="btn btn-primary for-developers mt-2 sm:hidden">
              Try the sandbox
            </Link>
          </nav>
        </div>
      )}
    </>
  )
}
