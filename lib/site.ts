const CANONICAL_SITE_URL = 'https://aegistrust.digital'

/** Public URLs always use the canonical domain, never a Vercel preview host. */
function publicSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || ''
  try {
    const url = new URL(raw)
    if (url.protocol === 'https:' && !url.hostname.endsWith('.vercel.app')) return url.origin
  } catch {
    /* fall through to the canonical domain */
  }
  return CANONICAL_SITE_URL
}

export const SITE_URL = publicSiteUrl()
