export type NavLink = { href: string; label: string }

/** Primary navigation, shared by the desktop header, mobile menu and footer. */
export const NAV_LINKS: NavLink[] = [
  { href: '/platform', label: 'Platform' },
  { href: '/thesis', label: 'Thesis' },
  { href: '/sandbox', label: 'Sandbox' },
  { href: '/ledger', label: 'Action Ledger' },
  { href: '/neutrality', label: 'Neutrality' },
  { href: '/compare', label: 'Compare' },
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
