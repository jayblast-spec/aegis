import type { Metadata } from 'next'
import { Check, Gauge, ListChecks, Power, UserCheck } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { PageShell, PageIntro, NextStep, Eyebrow } from '../components/PageShell'
import { PlainWords, Steps, Example, Faq } from '../components/Explain'

export const metadata: Metadata = {
  title: 'Platform — Four pillars of agent trust | AegisTrust',
  description: 'How AegisTrust keeps AI agents inside your rules: what they may do, how far they may go, who must approve, and a kill switch. Explained in plain language.',
  alternates: { canonical: `${SITE_URL}/platform` },
}

// Each pillar lists only what the live API does today.
const pillars = [
  {
    icon: ListChecks,
    title: 'What an agent may do',
    plain: 'A list of jobs the agent is allowed to do, and the details it must stay within.',
    body: 'You name the kinds of action an agent may take (for example “pump” or “payments”), the exact actions inside each, and the values it may use, such as which zones or which recipients. Anything not on the list is refused.',
    points: ['Allowed action types and actions', 'Allowed values, e.g. zone VING1 or AUSG1', 'Unknown or misspelled requests are refused'],
  },
  {
    icon: Gauge,
    title: 'How far it may go',
    plain: 'Limits on how much, how often and how big, so a mistake stays small.',
    body: 'Set limits that suit the work: how many times per hour, how large a measured amount (like litres per minute), and, only if money is involved, how much per action or per day.',
    points: ['Rate limits, e.g. 6 per hour', 'Measured limits, e.g. ≤ 5,000 litres/min', 'Optional spending caps per action or per day'],
  },
  {
    icon: UserCheck,
    title: 'Who must say yes',
    plain: 'For the important things, a person has to approve first. You choose who and how many.',
    body: 'Mark an action as always needing approval, never needing it, or needing it above an amount. A one-person business approves alone; a team can require two or more people. One “no” stops it.',
    points: ['Always, never, or above an amount', '1 to 5 approvers, your choice', 'Each approval works once, for that exact request'],
  },
  {
    icon: Power,
    title: 'Stop it at once',
    plain: 'An off switch for one agent, or for all of them.',
    body: 'Revoking an agent kills its key on the server. Its very next request is refused, and anything it was waiting on is cancelled. Every decision is written to a log that cannot be edited.',
    points: ['Revoke one agent or all agents', 'Waiting requests are cancelled', 'Every decision logged, append-only'],
  },
]

export default function PlatformPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="Platform" title={<>Four pillars of <span className="accent">agent</span> trust.</>}>
        <p>An AI agent is software that does things for you: sends messages, makes payments, switches equipment on. AegisTrust is the set of rules it has to check with first.</p>
      </PageIntro>

      <PlainWords>
        <p>Think of hiring a new assistant and giving them a company card. You would tell them what they can buy, set a spending limit, ask them to check with you before anything big, and keep the right to take the card back.</p>
        <p className="text-ink-mute">AegisTrust does the same for AI agents. The difference: the rules are checked by a computer every single time, before the agent acts, and every answer is written down.</p>
      </PlainWords>

      <section className="border-b border-hairline">
        <div className="container-page py-14 md:py-20">
          <Eyebrow>The four pillars</Eyebrow>
          <ul className="mt-8 grid border-l border-t border-hairline md:grid-cols-2">
            {pillars.map((p, i) => {
              const Icon = p.icon
              return (
                <li key={p.title} className="flex flex-col border-b border-r border-hairline p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <Icon className="h-6 w-6 text-brand-text" aria-hidden="true" />
                    <span className="font-mono text-micro text-ink-mute">0{i + 1}</span>
                  </div>
                  <h2 className="mt-6 text-heading-lg font-semibold text-ink">{p.title}</h2>
                  <p className="mt-2 text-base font-medium text-ink-2">{p.plain}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-mute">{p.body}</p>
                  <ul className="mt-6 space-y-2 border-t border-hairline pt-5 text-caption text-ink-2">
                    {p.points.map(pt => (
                      <li key={pt} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand-text" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <Steps
        label="What happens, step by step"
        title="Every time an agent wants to act"
        steps={[
          { title: 'The agent asks', body: 'Before doing anything, the agent sends AegisTrust a short note: what it wants to do and the details, like “start pump 3 in zone VING1”.' },
          { title: 'AegisTrust checks your rules', body: 'Is this action allowed? Are the details inside the limits? Has it done this too often? Does it need a person to approve?' },
          { title: 'One of three answers', body: <><strong className="font-medium text-ink">Allowed</strong>: go ahead. <strong className="font-medium text-ink">Held</strong>: wait for approval. <strong className="font-medium text-ink">Blocked</strong>: not permitted, with the reason.</> },
          { title: 'Written down', body: 'The question and the answer are saved in the action ledger, so you can always see what happened and why.' },
        ]}
      />

      <Example title="A flood team that never sleeps">
        <p>A city water team runs an AI agent that watches river levels overnight. It is allowed to start pumps, but only in two zones and never above 5,000 litres a minute, and a duty officer must approve each start.</p>
        <p>At 3 a.m. the river rises. The agent asks to start pump 3. AegisTrust holds the request and the duty officer approves it from their phone. Ten minutes later something tricks the agent into asking for a pump in a zone it does not cover: AegisTrust blocks it, and the attempt is on the record.</p>
      </Example>

      <Faq
        items={[
          { q: 'Do I need to be technical to use AegisTrust?', a: 'Not to set the rules or approve requests: that is done in the owner console. Connecting an agent needs one small change by whoever builds or runs it: the agent must ask AegisTrust before it acts.' },
          { q: 'Is AegisTrust only about money?', a: 'No. Money is optional. Most rules are about actions: which ones, how often, how large, and who must approve. Spending limits are there when an agent handles money.' },
          { q: 'Does AegisTrust see my data?', a: 'AegisTrust sees only what the agent sends about the action it wants to take: its name, type and details such as a zone or an amount. It does not read your email, files or conversations.' },
          { q: 'How does the agent get connected?', a: 'Whoever builds or runs the agent adds one step at the point where it acts: ask AegisTrust first, then follow the answer. Place that step in front of every action you care about.' },
        ]}
      />

      <NextStep href="/sandbox" label="Try it" title="See these rules decide, live, in the sandbox" />
    </PageShell>
  )
}
