import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import { SITE_URL } from '@/lib/site'

// Self-hosted at build time with a size-matched fallback, so the font swap causes no layout shift.
const geist = Geist({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-geist' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Aegis — Your digital embassy',
  description: 'Portable authority for the agentic world.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body>
        {children}
      </body>
    </html>
  )
}
