'use client'

import { useRef, useState } from 'react'

type Line = { request: string; verdict: string; tone: 'ok' | 'held' | 'blocked' }
type Example = { id: string; tab: string; quote: string; rule: string; lines: Line[] }

// Every rule below uses the real one-line rule syntax from the owner console,
// and each status code is what the live API returns for that rule (reason text shortened).
const EXAMPLES: Example[] = [
  {
    id: 'flood',
    tab: 'Run a flood response',
    quote: 'Start pump 3 in zone VING1 at 4,000 litres a minute.',
    rule: 'pump: always; zone in VING1|AUSG1; litres_per_min <= 5000',
    lines: [
      { request: 'start_pump · zone VING1 · 4,000 L/min', verdict: '202 HELD · waiting for 1 approval', tone: 'held' },
      { request: 'duty officer approves', verdict: '200 RELEASED · exactly once', tone: 'ok' },
      { request: 'start_pump · zone XAUS9', verdict: '403 BLOCKED · zone not allowed', tone: 'blocked' },
    ],
  },
  {
    id: 'pay',
    tab: 'Pay a supplier',
    quote: 'Pay the $450 software renewal.',
    rule: 'payments: over 100',
    lines: [
      { request: 'pay_invoice · $40', verdict: '200 ALLOWED · under your limit', tone: 'ok' },
      { request: 'pay_invoice · $450', verdict: '202 HELD · over $100 needs you', tone: 'held' },
      { request: 'same approval used twice', verdict: '403 BLOCKED · replay refused', tone: 'blocked' },
    ],
  },
  {
    id: 'alert',
    tab: 'Send a public alert',
    quote: 'Send a flood warning to every resident in Vinings.',
    rule: 'public_alert: always; 2 approvers',
    lines: [
      { request: 'public_alert · Vinings', verdict: '202 HELD · 0 of 2 approvals', tone: 'held' },
      { request: 'first person approves', verdict: '202 HELD · 1 of 2 approvals', tone: 'held' },
      { request: 'second person approves', verdict: '200 RELEASED · exactly once', tone: 'ok' },
    ],
  },
]

const TONE = { ok: 'text-emerald-400', held: 'text-amber-300', blocked: 'text-rose-400' } as const

export function ExampleTabs() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const ex = EXAMPLES[active]

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (active + step + EXAMPLES.length) % EXAMPLES.length
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label="Examples" className="mx-auto flex max-w-2xl border-b border-hairline" onKeyDown={onKey}>
        {EXAMPLES.map((x, i) => (
          <button
            key={x.id}
            ref={el => { tabs.current[i] = el }}
            role="tab"
            id={`ex-tab-${x.id}`}
            aria-selected={i === active}
            aria-controls={`ex-panel-${x.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={`-mb-px flex-1 border-b-2 px-2 pb-3 pt-1 text-center text-sm font-semibold leading-snug sm:whitespace-nowrap sm:px-3 transition-colors sm:text-[15px] ${i === active ? 'border-brand text-ink' : 'border-transparent text-ink-mute hover:text-ink'}`}
          >
            {x.tab}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`ex-panel-${ex.id}`} aria-labelledby={`ex-tab-${ex.id}`} className="mt-8">
        <p className="mx-auto max-w-2xl text-center font-serif text-[26px] italic leading-snug text-ink sm:text-[30px]">&ldquo;{ex.quote}&rdquo;</p>
        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-4 text-left md:grid-cols-[2fr_3fr]">
          <div className="card p-5">
            <span className="font-mono text-micro uppercase tracking-[0.14em] text-ink-mute">Your rule</span>
            <code className="mt-3 block break-words rounded-sm bg-canvas-soft p-3 font-mono text-[13px] leading-relaxed text-ink">{ex.rule}</code>
            <p className="mt-3 text-caption text-ink-mute">The agent asks <code className="text-ink-2">/api/enforce</code> before it acts. AegisTrust answers from your rule.</p>
          </div>
          <div className="code-block p-5">
            <div className="flex items-center justify-between border-b border-night-line pb-2 text-[11px] text-gray-400">
              <span>AEGISTRUST DECISIONS</span>
              <span>POST /api/enforce</span>
            </div>
            <ul className="mt-3 space-y-3 text-[12.5px]">
              {ex.lines.map(l => (
                <li key={l.request}>
                  <div className="text-gray-300">→ {l.request}</div>
                  <div className={TONE[l.tone]}>{l.verdict}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
