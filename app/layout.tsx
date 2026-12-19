import type { Metadata, Viewport } from 'next'
import { Geist, Instrument_Serif } from 'next/font/google'
import './globals.css'
import { SITE_URL } from '@/lib/site'
import { audienceBootScript } from './lib/audience'

// Self-hosted at build time with a size-matched fallback, so the font swap causes no layout shift.
const geist = Geist({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-geist' })
// One italic serif cut, used only for the single accent word in big headings.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', display: 'swap', variable: '--font-serif' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'AegisTrust: you decide what AI is allowed to do',
  description: 'Set simple rules for AI assistants that connect to AegisTrust. Each action is allowed, held for your OK, or stopped. AegisTrust does not control ChatGPT or Gemini on its own.',
  appleWebApp: {
    capable: true,
    title: 'AegisTrust',
    statusBarStyle: 'default',
  },
  icons: {
    apple: '/icons/icon-192.png',
  },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${serif.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: audienceBootScript() }} />
        {children}
      </body>
    </html>
  )
}
