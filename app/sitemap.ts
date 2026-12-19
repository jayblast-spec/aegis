import type { MetadataRoute } from 'next'
import { comparisons } from '@/lib/compare'
import { SITE_URL } from '@/lib/site'
import { GUIDES } from './guides/guides'

const sections = ['platform', 'thesis', 'sandbox', 'ledger', 'neutrality'] as const

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    ...sections.map(s => ({
      url: `${SITE_URL}/${s}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    { url: `${SITE_URL}/connect`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/guides`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    ...GUIDES.map(guide => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/compare`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    ...comparisons.map(c => ({
      url: `${SITE_URL}/compare/${c.slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}
