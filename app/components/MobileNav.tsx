'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { NAV_LINKS, isActivePath } from '../lib/siteNav'

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  // Close on navigation and on Escape.
  useEffect(() => {
    setIsOpen(false)
  }, [pathname])
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-10 items-center justify-center rounded-sm border border-hairline text-ink transition-colors hover:bg-canvas-soft lg:hidden"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {isOpen && (
          <div
            id="mobile-menu"
            className="menu-enter absolute left-0 right-0 top-16 border-b border-hairline bg-canvas shadow-float lg:hidden"
          >
            <nav aria-label="Mobile" className="container-page flex flex-col gap-1 py-3">
              {NAV_LINKS.map(link => {
                const active = isActivePath(pathname, link.href)
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-sm px-3 py-3 text-[15px] transition-colors ${active ? 'bg-brand-tint font-medium text-brand-text' : 'text-ink hover:bg-canvas-soft'}`}
                  >
                    {link.label}
                  </Link>
                )
              })}
              <Link
                href="/console"
                onClick={() => setIsOpen(false)}
                aria-current={isActivePath(pathname, '/console') ? 'page' : undefined}
                className={`rounded-sm px-3 py-3 text-[15px] transition-colors ${isActivePath(pathname, '/console') ? 'bg-brand-tint font-medium text-brand-text' : 'text-ink hover:bg-canvas-soft'}`}
              >
                Console
              </Link>
              <Link href="/sandbox" onClick={() => setIsOpen(false)} className="btn btn-primary mt-2 sm:hidden">
                Try the sandbox
              </Link>
            </nav>
          </div>
        )}
    </>
  )
}
