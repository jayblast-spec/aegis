import Link from 'next/link'
import { Faq } from '../Explain'
import { SectionLabel } from '../PageShell'

const examples = [
  {
    href: '/sandbox?scenario=draft-reply',
    kicker: 'Allowed',
    title: 'Draft a client reply',
    body: 'It is inside the rules, so the assistant can go ahead.',
    className: 'border-emerald-200 bg-brand-tint',
    kickerClass: 'text-brand-text',
  },
  {
    href: '/sandbox?scenario=renewal',
    kicker: 'Waiting for your OK',
    title: 'Renew a $450 subscription',
    body: 'It costs more than the amount that asks you, so nothing is paid until you say yes.',
    className: 'border-amber-300 bg-amber-50',
    kickerClass: 'text-amber-900',
  },
  {
    href: '/sandbox?scenario=scam-email',
    kicker: 'Stopped',
    title: 'Send a customer list to an unknown site',
    body: 'That is not allowed, so the request is refused and written down.',
    className: 'border-rose-200 bg-rose-50',
    kickerClass: 'text-rose-800',
  },
]

const steps = [
  { title: 'Say what it may help with', body: 'Drafting, bills, or only looking things up. If a job is not on the list, it is stopped.' },
  { title: 'Choose how careful to be', body: 'Ask before every action, ask before spending over $100, or ask only for a large bill. Set a daily spending limit.' },
  { title: 'Let a connected app ask', body: 'When an app that uses AegisTrust wants to act, it is allowed, held for your OK, or stopped. You can turn an assistant off.' },
]

export function EveryoneHome() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-hairline">
        <div className="hero-lattice pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 text-center md:py-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/aegis-shield-360.webp"
            width={96}
            height={96}
            alt=""
            className="mx-auto h-20 w-20 rounded-2xl shadow-[0_16px_40px_-18px_rgba(4,120,87,0.55)] ring-1 ring-black/10"
          />
          <h1 className="mx-auto mt-8 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-ink sm:text-display-lg lg:text-display-xl">
            The company that builds the AI cannot also be the <span className="accent">referee</span>.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-body-lg text-ink-mute">
            OpenAI, Anthropic, Google, and xAI build ChatGPT, Claude, Gemini, and Grok. AegisTrust sits outside those companies, on your side, and only for assistants you connect. Set a rule like &ldquo;ask me before spending over $50&rdquo; or &ldquo;never delete my files.&rdquo;
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link href="/connect" className="btn btn-primary btn-lg min-h-11 w-full sm:w-auto">
              Connect AI
            </Link>
            <Link href="/sandbox" className="btn btn-secondary btn-lg min-h-11 w-full sm:w-auto">
              Try it free, no sign-up
            </Link>
          </div>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ink-mute">
            Connecting takes about 2 minutes. AegisTrust does not step into a chat unless that assistant is set up to ask first.
          </p>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-ink-mute">
            AegisTrust is an early build. It has not been externally audited.
          </p>

          <ul className="mx-auto mt-12 grid max-w-5xl gap-4 text-left md:grid-cols-3">
            {examples.map(card => (
              <li key={card.href}>
                <Link href={card.href} className={`flex h-full min-h-11 flex-col rounded-lg border p-5 transition-colors hover:bg-canvas ${card.className}`}>
                  <span className={`text-sm font-semibold ${card.kickerClass}`}>{card.kicker}</span>
                  <span className="mt-3 text-heading-md font-semibold text-ink">{card.title}</span>
                  <span className="mt-2 text-sm leading-relaxed text-ink-2">{card.body}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-mute">Examples you can press. They open the practice room with that story ready.</p>
        </div>
      </section>

      <div id="faq" className="scroll-mt-24">
        <Faq
          label="Common questions"
          items={[
            {
              q: 'My ChatGPT, Claude, Gemini, or Grok already talks to me directly. Why do I need Aegis in the middle?',
              a: 'Because the company that builds the AI cannot grade its own homework. A silent model update, a hidden instruction inside an email or a webpage, or a tool call you never asked for happens inside that company\'s own loop. Most people also use more than one AI across chat, email, docs, and automations, and those products do not share one rulebook that you own. AegisTrust is the independent referee: it sits outside every AI company, reports only to you, gives you one Emergency Hard Stop across the assistants you connected, and writes each decision to an append-only receipt those companies cannot edit or delete. It does not intercept a chat unless that assistant is connected. Connecting takes about 2 minutes on the Connect AI page.',
            },
            {
              q: 'Does this control ChatGPT?',
              a: 'No. AegisTrust does not sit inside ChatGPT, Claude, Gemini, Grok, or other assistants and stop them on its own. It answers apps and assistants that connect to AegisTrust, such as FloodOS, or that you connect from the Connect AI page. The names in the practice room are sample assistants.',
            },
            {
              q: 'Do I need to code?',
              a: 'No. The practice room needs no sign-up and no code. You pick what the assistant may help with, how careful it should be, and a daily spending limit. When you want to keep rules, My rules is a form: Allow, Ask me first, or Never.',
            },
            {
              q: 'Is my data safe?',
              a: 'AegisTrust stores a scrambled copy of your sign-in key, not the key itself, and a record of the action a connected app asked to take. It does not read your inbox or your files. This is an early build and has not been externally audited. Keep the sign-in key private, and download a backup when it is shown. We cannot show it again.',
            },
          ]}
        />
      </div>

      <section id="how" className="scroll-mt-24 border-b border-hairline">
        <div className="container-page py-14 md:py-20">
          <SectionLabel href="/platform" linkLabel="More detail">How it works</SectionLabel>
          <h2 className="mt-5 max-w-3xl text-display-md text-ink">You set the rules once. A connected assistant has to ask.</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-hairline p-5">
                <span className="font-mono text-micro text-brand-text">0{index + 1}</span>
                <h3 className="mt-2 font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-mute">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/connect" className="btn btn-primary btn-lg min-h-11 w-full sm:w-auto">Connect AI</Link>
            <Link href="/sandbox" className="btn btn-secondary btn-lg min-h-11 w-full sm:w-auto">Try it free, no sign-up</Link>
            <Link href="/guides" className="btn btn-secondary btn-lg min-h-11 w-full sm:w-auto">Read the guides</Link>
          </div>
        </div>
      </section>

      <section className="border-b border-hairline">
        <div className="container-page py-14 md:py-20">
          <SectionLabel href="/guides" linkLabel="All guides">Start here</SectionLabel>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ['/guides/stop-ai-spending-without-asking', 'Spending', 'Stop an assistant from paying a bill you did not approve.'],
              ['/guides/small-business-approval-checklist', 'A small shop', 'A checklist for allow, ask, and never.'],
              ['/guides/scam-emails-and-prompt-injection', 'Scam email', 'What to do when a message tries to steal a customer list.'],
            ].map(([href, kicker, text]) => (
              <li key={href}>
                <Link href={href} className="flex h-full min-h-11 flex-col rounded-lg border border-hairline p-5 hover:bg-canvas-soft">
                  <span className="text-sm font-semibold text-brand-text">{kicker}</span>
                  <span className="mt-2 text-sm leading-relaxed text-ink-2">{text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
