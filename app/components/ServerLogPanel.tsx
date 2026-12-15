import { ListTree } from 'lucide-react'
import type { DecisionLogEntry } from '@/lib/aegisSDK'
import { DecisionTable } from './DecisionTable'

/** The sandbox's server-side decision log, read back from the API. */
export function ServerLogPanel({ rows, revoked, empty, action }: { rows: DecisionLogEntry[]; revoked: boolean; empty: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card shadow-lift">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4 font-mono text-micro">
        <span className="flex items-center gap-2 text-ink-mute">
          <ListTree className="h-4 w-4 text-brand-text" aria-hidden="true" />
          SERVER DECISION LOG
        </span>
        <span className="flex items-center gap-3">
          {action}
          <span className={`flex items-center gap-1.5 font-semibold ${revoked ? 'text-rose-700' : 'text-brand-text'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${revoked ? 'bg-rose-600' : 'bg-brand'}`} aria-hidden="true" />
            {revoked ? 'AGENTS REVOKED' : 'RUNNING'}
          </span>
        </span>
      </div>
      <div className="max-h-[420px] overflow-y-auto px-5 py-4">
        {rows.length === 0 ? <div className="font-mono text-micro text-ink-mute">{empty}</div> : <DecisionTable rows={rows} />}
      </div>
    </div>
  )
}
