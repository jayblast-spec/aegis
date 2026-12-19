export type NavLink = { href: string; label: string }

/** Everyday labels. Developer labels stay available behind For Developers. */
export const EVERYONE_NAV: NavLink[] = [
  { href: '/sandbox', label: 'Try it' },
  { href: '/connect', label: 'Connect AI' },
  { href: '/console', label: 'My rules' },
  { href: '/ledger', label: 'History' },
  { href: '/platform', label: 'How it works' },
  { href: '/guides', label: 'Guides' },
]

/** Primary navigation for For Developers, shared by the header, mobile menu and footer. */
export const NAV_LINKS: NavLink[] = [
  { href: '/platform', label: 'Platform' },
  { href: '/thesis', label: 'Thesis' },
  { href: '/sandbox', label: 'Sandbox' },
  { href: '/ledger', label: 'Action Ledger' },
  { href: '/neutrality', label: 'Neutrality' },
  { href: '/compare', label: 'Compare' },
]

export const DEVELOPER_EXTRA: NavLink[] = [
  { href: '/connect', label: 'Connect AI' },
  { href: '/console', label: 'Console' },
  { href: '/test', label: 'Test' },
]

/**
 * The site used to be one page with in-page anchors. Old links such as
 * /#sandbox or /#receipt are mapped to the routes that replaced them.
 */
export const LEGACY_HASH_ROUTES: Record<string, string> = {
  platform: '/platform',
  thesis: '/thesis',
  sandbox: '/sandbox',
  receipt: '/ledger',
  'neutral-advantage': '/neutrality',
}

export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
