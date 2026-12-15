import { ChevronDown } from 'lucide-react'
import { Eyebrow } from './PageShell'

/**
 * Plain-language building blocks for readers who are not technical.
 * Server-rendered; the FAQ uses <details>, so none of this ships JavaScript.
 */

/** "In plain words": one everyday comparison that explains the page. */
export function PlainWords({ children }: { children: React.ReactNode }) {
  return (
    <section className="border-b border-hairline bg-brand-tint/60">
      <div className="container-page py-12 md:py-16">
        <Eyebrow>In plain words</Eyebrow>
        <div className="mt-5 max-w-3xl space-y-4 text-[19px] leading-relaxed text-ink md:text-[21px]">{children}</div>
      </div>
    </section>
  )
}

/** Numbered steps in a ruled grid. */
export function Steps({ label, title, steps }: { label: string; title?: string; steps: { title: string; body: React.ReactNode }[] }) {
  const cols = steps.length === 4 ? 'lg:grid-cols-4' : steps.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
  return (
    <section className="border-b border-hairline">
      <div className="container-page py-14 md:py-20">
        <Eyebrow>{label}</Eyebrow>
        {title && <h2 className="mt-5 max-w-3xl text-display-md text-ink md:text-display-lg">{title}</h2>}
        <ol className={`mt-10 grid border-l border-t border-hairline sm:grid-cols-2 ${cols}`}>
          {steps.map((s, i) => (
            <li key={s.title} className="border-b border-r border-hairline p-6 md:p-7">
              <span className="font-mono text-micro text-brand-text">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 text-heading-md font-semibold text-ink">{s.title}</h3>
              <div className="mt-2 text-sm leading-relaxed text-ink-mute">{s.body}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** A short worked story: who, what they set, what happened. */
export function Example({ label = 'A real-world example', title, children }: { label?: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-hairline bg-canvas-soft">
      <div className="container-page py-14 md:py-20">
        <Eyebrow>{label}</Eyebrow>
        <h2 className="mt-5 max-w-3xl text-display-md text-ink">{title}</h2>
        <div className="mt-6 max-w-3xl space-y-4 text-base leading-relaxed text-ink-2">{children}</div>
      </div>
    </section>
  )
}

/** Common questions, answered briefly. */
export function Faq({ items, label = 'Common questions' }: { items: { q: string; a: React.ReactNode }[]; label?: string }) {
  return (
    <section className="border-b border-hairline">
      <div className="container-page py-14 md:py-20">
        <Eyebrow>{label}</Eyebrow>
        <div className="mt-8 max-w-3xl divide-y divide-hairline border-y border-hairline">
          {items.map(it => (
            <details key={it.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {it.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-ink-mute transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pb-5 text-sm leading-relaxed text-ink-mute">{it.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
