import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/site'
import { PageShell } from './components/PageShell'
import { LegacyHashRedirect } from './components/LegacyHashRedirect'
import { EveryoneHome } from './components/home/EveryoneHome'
import { DeveloperHome } from './components/home/DeveloperHome'

export const metadata: Metadata = {
  title: 'AegisTrust: let AI work inside rules you set',
  description: 'OpenAI, Anthropic, Google, and xAI build the AI, so they cannot also be the referee. AegisTrust is the independent rulebook for assistants you connect. It does not intercept ChatGPT, Claude, Gemini, or Grok on its own.',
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
