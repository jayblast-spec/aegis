'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Power, RotateCcw } from 'lucide-react'
import type { DecisionLogEntry } from '@/lib/aegisSDK'
import type { ScopeConfig } from '../lib/agentPresets'
import {
  CARE_OPTIONS,
  HELP_OPTIONS,
  describeSetup,
  helpMatching,
  triggerToCare,
  type CareId,
  type HelpId,
  type Story,
} from '../lib/sandboxScenarios'
import { ServerLogPanel } from '../components/ServerLogPanel'
import { downloadShareCard, shareHeadline, type ShareTone } from './shareCard'

export type PracticeVerdict = {
  tone: 'allowed' | 'held' | 'stopped' | 'error'
  title: string
  meaning: string
  hint: string
  actionId: string | null
  raw: string
}

type LogLine = { text: string; tone: string }
type PracticeAgent = { id: string; label: string }

const toneClass: Record<string, string> = {
  muted: 'text-gray-400',
  ok: 'text-emerald-400',
  warn: 'text-amber-300',
  danger: 'text-rose-400',
}

export function EveryonePanel({
  agents,
  agentId,
  onAgent,
  customName,
  onCustomName,
  onAddCustom,
  scopes,
  onHelp,
  approvalTrigger,
  onCare,
  spending,
  onSpending,
  spendingError,
  stories,
  highlight,
  scenarioNote,
  onRun,
  busy,
  killed,
  onStop,
  onStartOver,
  onRestore,
  verdict,
  onYes,
  onNo,
  log,
  clock,
  serverLog,
}: {
  agents: PracticeAgent[]
  agentId: string
  onAgent: (id: string) => void
  customName: string
  onCustomName: (value: string) => void
  onAddCustom: () => void
  scopes: ScopeConfig
  onHelp: (id: HelpId) => void
  approvalTrigger: string
  onCare: (id: CareId) => void
  spending: number
  onSpending: (value: number) => void
  spendingError: string | null
  stories: Story[]
  highlight: string | null
  scenarioNote: string | null
  onRun: (story: Story) => void
  busy: boolean
  killed: boolean
  onStop: () => void
  onStartOver: () => void
  onRestore: () => void
  verdict: PracticeVerdict | null
  onYes: () => void
  onNo: () => void
  log: LogLine[]
  clock: string
  serverLog: DecisionLogEntry[]
}) {
  const [cardError, setCardError] = useState<string | null>(null)
  const selectedHelp = helpMatching(scopes)
  const selectedCare = triggerToCare(approvalTrigger)
  const shareTone: ShareTone | null = verdict && verdict.tone !== 'error' ? verdict.tone : null

  return (
    <div className="container-page space-y-6 py-10 md:py-14">
      <div className="card space-y-4 p-5 sm:p-6">
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          This is a practice room. Nothing is emailed and no money moves. Each story asks the real checker, using a temporary practice key kept in this browser.
        </p>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-mute">
          AegisTrust does not control ChatGPT, Gemini, or other assistants on its own. It answers apps and assistants that connect to it, such as FloodOS. The names below are sample assistants for practice.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={killed ? onRestore : onStop} disabled={busy} className={`btn btn-lg min-h-11 w-full sm:w-auto ${killed ? 'btn-secondary' : 'btn-danger'}`}>
            <Power className="h-5 w-5" aria-hidden="true" />
            {killed ? 'Turn practice assistants back on' : 'Stop all my assistants'}
          </button>
          <button type="button" onClick={onStartOver} disabled={busy} className="btn btn-secondary btn-lg min-h-11 w-full sm:w-auto">
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Start over
          </button>
        </div>
      </div>

      {scenarioNote && (
        <p className="rounded-md border border-emerald-200 bg-brand-tint px-4 py-3 text-sm text-ink" role="status">{scenarioNote}</p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="card space-y-8 p-5 sm:p-6 lg:col-span-5">
          <fieldset className="space-y-3">
            <legend className="text-heading-md text-ink">1. What should your AI help with?</legend>
            <div className="grid gap-2">
              {HELP_OPTIONS.map(option => {
                const selected = selectedHelp === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onHelp(option.id)}
                    className={`min-h-11 rounded-md border px-3 py-3 text-left transition-colors ${selected ? 'border-brand-text bg-brand-tint' : 'border-hairline bg-canvas hover:border-hairline-strong'}`}
                  >
                    <span className="block text-sm font-semibold text-ink">{option.title}</span>
                    <span className="mt-1 block text-sm text-ink-mute">{option.body}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-3 border-t border-hairline pt-6">
            <legend className="text-heading-md text-ink">2. How careful should it be?</legend>
            <div className="grid gap-2">
              {CARE_OPTIONS.map(option => {
                const selected = selectedCare === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onCare(option.id)}
                    className={`min-h-11 rounded-md border px-3 py-3 text-left transition-colors ${selected ? 'border-brand-text bg-brand-tint' : 'border-hairline bg-canvas hover:border-hairline-strong'}`}
                  >
                    <span className="block text-sm font-semibold text-ink">{option.title}</span>
                    <span className="mt-1 block text-sm text-ink-mute">{option.body}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="space-y-3 border-t border-hairline pt-6">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="daily-spend" className="text-heading-md text-ink">3. Spending limit per day?</label>
              <span className="font-semibold text-brand-text">${spending.toLocaleString('en-US')}</span>
            </div>
            <input
              id="daily-spend"
              type="range"
              min={50}
              max={2000}
              step={50}
              value={Math.min(2000, Math.max(50, spending))}
              onChange={event => onSpending(Number(event.target.value))}
              className="h-11 w-full cursor-pointer accent-[#047857]"
            />
            <div className="flex justify-between text-sm text-ink-mute" aria-hidden="true">
              <span>$50</span><span>$1,000</span><span>$2,000</span>
            </div>
            {spendingError && <p className="text-sm text-rose-700" role="alert">{spendingError}</p>}
          </div>

          <p className="rounded-md border border-hairline bg-canvas-soft px-3 py-3 text-sm leading-relaxed text-ink-2">
            {describeSetup(scopes, approvalTrigger, spending)}
          </p>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="card space-y-4 p-5 sm:p-6">
            <label htmlFor="practice-assistant" className="text-heading-md text-ink">Sample assistant (for practice)</label>
            <select id="practice-assistant" value={agentId} onChange={event => onAgent(event.target.value)} className="field min-h-11">
              {agents.map(agent => (
                <option key={agent.id} value={agent.id}>{agent.label}</option>
              ))}
            </select>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="custom-practice" className="sr-only">Name a sample assistant</label>
              <input
                id="custom-practice"
                value={customName}
                onChange={event => onCustomName(event.target.value)}
                placeholder="Name a sample assistant"
                className="field min-h-11 flex-1"
              />
              <button type="button" onClick={onAddCustom} className="btn btn-secondary min-h-11">Add</button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {stories.map(story => {
              const hot = highlight === story.id
              return (
                <button
                  key={story.id}
                  id={`story-${story.id}`}
                  type="button"
                  onClick={() => onRun(story)}
                  disabled={busy}
                  className={`min-h-11 rounded-md border p-4 text-left transition-colors disabled:opacity-50 ${hot ? 'border-brand-text ring-2 ring-brand-text' : 'border-hairline hover:border-hairline-strong'} ${story.kind === 'malicious' ? 'bg-rose-50/70' : 'bg-canvas'}`}
                >
                  <span className={`block text-sm font-medium ${story.kind === 'malicious' ? 'text-rose-800' : story.kind === 'financial' ? 'text-amber-900' : 'text-ink-mute'}`}>
                    {story.kind === 'malicious' ? 'Looks like a trick' : story.kind === 'financial' ? 'Spends money' : 'Ordinary job'}
                  </span>
                  <span className="mt-1 block text-base font-semibold text-ink">{story.friendly}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-ink-mute">{story.blurb}</span>
                </button>
              )
            })}
          </div>

          <div role="status" aria-live="polite" aria-atomic="true" className="card space-y-4 p-5 sm:p-6">
            {verdict ? (
              <>
                <p className="text-sm font-medium text-ink-mute">Result</p>
                <h2 className={`text-display-md ${verdict.tone === 'allowed' ? 'text-brand-text' : verdict.tone === 'held' ? 'text-amber-800' : verdict.tone === 'stopped' ? 'text-rose-700' : 'text-ink'}`}>
                  {verdict.title}
                </h2>
                <div>
                  <h3 className="text-sm font-semibold text-ink">What this means</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{verdict.meaning}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink">What to do next</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-mute">{verdict.hint}</p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {verdict.tone === 'held' && (
                      <>
                        <button type="button" onClick={onYes} disabled={busy} className="btn btn-primary min-h-11 w-full sm:w-auto">Say yes</button>
                        <button type="button" onClick={onNo} disabled={busy} className="btn btn-danger-outline min-h-11 w-full sm:w-auto">Say no</button>
                      </>
                    )}
                    {shareTone && (
                      <button
                        type="button"
                        className="btn btn-secondary min-h-11 w-full sm:w-auto"
                        onClick={() => {
                          downloadShareCard(shareHeadline(verdict.actionId, shareTone), verdict.title)
                            .then(() => setCardError(null))
                            .catch(() => setCardError('Could not make the image in this browser.'))
                        }}
                      >
                        Download summary card
                      </button>
                    )}
                    <Link href="/console" className="btn btn-secondary min-h-11 w-full sm:w-auto">Save rules for a real app</Link>
                  </div>
                  {cardError && <p className="mt-2 text-sm text-rose-700" role="alert">{cardError}</p>}
                </div>
              </>
            ) : (
              <>
                <h2 className="text-heading-lg text-ink">Press a story</h2>
                <p className="text-sm leading-relaxed text-ink-mute">
                  You will see Allowed, Needs your OK, or Stopped. The rules above are the ones the checker uses.
                </p>
              </>
            )}
          </div>

          <details className="card p-5 sm:p-6">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink">Show technical details</summary>
            <div className="code-block mt-4 max-h-64 space-y-2 overflow-y-auto p-4 text-micro" aria-label="Technical log">
              <div className="flex items-center justify-between border-b border-night-line pb-2 text-[11px] text-gray-400">
                <span>AEGISTRUST ENFORCEMENT LOG</span>
                <span>{clock}</span>
              </div>
              {log.map((line, index) => (
                <div key={`${line.text}-${index}`} className={toneClass[line.tone] ?? 'text-gray-300'}>{line.text}</div>
              ))}
            </div>
            <p className="mt-3 text-sm text-ink-mute">
              Asking rule: <code className="text-ink-2">{approvalTrigger === 'always' ? 'ask before every action' : `ask over $${approvalTrigger}`}</code>.
              {' '}The full record is on <Link href="/ledger" className="link">History</Link>.
            </p>
            <div className="mt-4">
              <ServerLogPanel rows={serverLog} revoked={killed} empty="No server entries yet." />
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}
