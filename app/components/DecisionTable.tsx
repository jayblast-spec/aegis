import type { DecisionLogEntry } from '@/lib/aegisSDK'

const decisionTone: Record<string, string> = {
  ALLOWED: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  REQUIRES_APPROVAL: 'text-amber-800 bg-amber-50 border-amber-200',
  BLOCKED: 'text-rose-700 bg-rose-50 border-rose-200',
}

export function DecisionTable({ rows }: { rows: DecisionLogEntry[] }) {
  if (rows.length === 0) return <p className="text-sm text-ink-mute">No entries yet.</p>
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
              <td className="py-2 pr-3 text-ink">{r.agentName ?? '—'}</td>
              <td className="py-2 pr-3 text-ink-2">{r.eventType}{r.action ? ` · ${r.action}` : ''}</td>
              <td className="py-2 pr-3">{r.decision ? <span className={`whitespace-nowrap rounded-xs border px-1.5 py-0.5 ${decisionTone[r.decision]}`}>{r.decision}</span> : <span className="text-ink-mute">—</span>}</td>
              <td className="py-2 pr-3 text-ink-2">{r.amount === null ? '—' : `$${r.amount.toFixed(2)}`}</td>
              <td className="py-2 pr-3 text-ink-mute">{r.actorType}</td>
              <td className="py-2 text-ink-mute">{r.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
