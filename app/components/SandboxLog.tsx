'use client'

import { motion } from 'framer-motion'

type LogTone = 'muted' | 'ok' | 'warn' | 'danger'

export interface LogLine {
  text: string
  tone: LogTone
}

interface SandboxLogProps {
  lines: LogLine[]
  banner: {
    text: string
    tone: 'idle' | 'ok' | 'warn' | 'danger'
  }
}

// Tones for the dark log surface (all AA on #1c1c1c).
const toneClasses: Record<LogTone | 'idle', string> = {
  muted: 'text-gray-400',
  ok: 'text-emerald-400',
  warn: 'text-amber-300',
  danger: 'text-rose-400',
  idle: 'text-gray-400',
}

export function SandboxLog({ lines, banner }: SandboxLogProps) {
  return (
    <div className="space-y-4">
      {/* Banner */}
      <motion.div
        className={`p-3 rounded-md border text-sm ${
          banner.tone === 'ok'
            ? 'bg-brand-tint border-emerald-200 text-brand-text'
            : banner.tone === 'warn'
            ? 'bg-amber-50 border-amber-200 text-amber-800'
            : banner.tone === 'danger'
            ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-canvas-soft border-hairline text-ink-mute'
        }`}
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        key={`banner-${banner.text}`}
      >
        {banner.text}
      </motion.div>

      {/* Log Lines */}
      <div className="code-block p-4 h-64 overflow-y-auto space-y-1 text-sm" role="log" aria-live="polite">
        {lines.map((line, idx) => (
          <motion.div
            key={`${idx}-${line.text}`}
            className={toneClasses[line.tone]}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            {line.text}
          </motion.div>
        ))}
      </div>
    </div>
  )
}
