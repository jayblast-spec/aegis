import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'
import { PageShell } from './components/PageShell'
import { LegacyHashRedirect } from './components/LegacyHashRedirect'
import { EveryoneHome } from './components/home/EveryoneHome'
import { DeveloperHome } from './components/home/DeveloperHome'

export const metadata: Metadata = {
  title: 'AegisTrust: let AI work inside rules you set',
  description: 'Set simple rules for AI assistants that connect to AegisTrust, such as ask me before spending over $50 or never delete my files. Try it free, no sign-up. AegisTrust does not control ChatGPT or Gemini on its own.',
  alternates: { canonical: SITE_URL },
}

export default function Home() {
  return (
    <PageShell>
      <LegacyHashRedirect />
      <div className="for-everyone">
        <EveryoneHome />
      </div>
      <div className="for-developers">
        <DeveloperHome />
      </div>
    </PageShell>
  )
}
