'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LEGACY_HASH_ROUTES } from '../lib/siteNav'

/** Sends old one-page anchors (/#sandbox, /#receipt, …) to their new routes. */
export function LegacyHashRedirect() {
  const router = useRouter()
  useEffect(() => {
    const go = () => {
      const target = LEGACY_HASH_ROUTES[window.location.hash.replace(/^#/, '')]
      if (target) router.replace(target)
    }
    go()
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [router])
  return null
}
