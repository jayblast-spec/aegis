import type { DecisionLogEntry } from '@/lib/aegisSDK'
import { plainActor, plainDecision, plainEvent, plainLogSummary } from '../lib/plainLanguage'

const decisionTone: Record<string, string> = {
  ALLOWED: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  REQUIRES_APPROVAL: 'text-amber-800 bg-amber-50 border-amber-200',
  BLOCKED: 'text-rose-700 bg-rose-50 border-rose-200',
}

export function DecisionTable({ rows, plain = false }: { rows: DecisionLogEntry[]; plain?: boolean }) {
  if (rows.length === 0) return <p className="text-sm text-ink-mute">No entries yet.</p>
  if (plain) return <DecisionCards rows={rows} />
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left font-mono text-micro">
        <thead>
          <tr className="border-b border-hairline text-ink-mute">
            <th scope="col" className="py-2 pr-3 font-medium">Time</th>
            <th scope="col" className="py-2 pr-3 font-medium">Agent</th>
            <th scope="col" className="py-2 pr-3 font-medium">Event</th>
            <th scope="col" className="py-2 pr-3 font-medium">Decision</th>
            <th scope="col" className="py-2 pr-3 font-medium">Amount</th>
            <th scope="col" className="py-2 pr-3 font-medium">Actor</th>
            <th scope="col" className="py-2 font-medium">Reason</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline-cool">
          {rows.map(r => (
            <tr key={r.id} className="align-top">
              <td className="whitespace-nowrap py-2 pr-3 text-ink-mute">{new Date(r.createdAt).toLocaleTimeString()}</td>
              <td className="py-2 pr-3 text-ink">{r.agentName ?? 'none'}</td>
              <td className="py-2 pr-3 text-ink-2">{r.eventType}{r.action ? ` · ${r.action}` : ''}</td>
              <td className="py-2 pr-3">{r.decision ? <span className={`whitespace-nowrap rounded-xs border px-1.5 py-0.5 ${decisionTone[r.decision] ?? ''}`}>{r.decision}</span> : <span className="text-ink-mute">none</span>}</td>
              <td className="py-2 pr-3 text-ink-2">{r.amount === null ? 'none' : `$${r.amount.toFixed(2)}`}</td>
              <td className="py-2 pr-3 text-ink-mute">{r.actorType}</td>
              <td className="py-2 text-ink-mute">{r.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DecisionCards({ rows }: { rows: DecisionLogEntry[] }) {
  return (
    <ul className="space-y-3">
      {rows.map(row => (
        <li key={row.id} id={`receipt-${row.id}`} className="rounded-md border border-hairline p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`rounded-xs border px-2 py-1 text-sm font-medium ${row.decision ? decisionTone[row.decision] ?? 'text-ink-mute' : 'text-ink-mute'}`}>
              {plainDecision(row.decision)}
            </span>
            <time className="text-sm text-ink-mute" dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time>
          </div>
          <p className="mt-3 font-medium text-ink">{row.action || plainEvent(row.eventType)}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-2">{plainLogSummary(row)}</p>
          <p className="mt-2 text-sm text-ink-mute">
            {row.agentName ? `Assistant: ${row.agentName}` : 'Assistant: not named'}
            {row.amount ? ` · $${row.amount.toFixed(2)}` : ''}
            {` · ${plainActor(row.actorType)}`}
          </p>
          <details className="mt-2">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-ink-mute">Technical details</summary>
            <p className="pb-2 text-sm text-ink-mute">Receipt {row.id} · {row.eventType} · {row.actorType} · {row.reason}</p>
          </details>
        </li>
      ))}
    </ul>
  )
}
