'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AegisAgent, AegisOwner } from '@/lib/aegisSDK'
import { AegisLogo } from '../components/SiteChrome'

type Step = { name: string; expected: string; got: string; pass: boolean }

/**
 * Live self-test: runs the full enforcement lifecycle against this
 * deployment's API with a fresh throwaway owner and reports pass/fail.
 */
export default function EnforcementSelfTest() {
  const [steps, setSteps] = useState<Step[]>([])
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setRunning(true)
    setError(null)
    const out: Step[] = []
    const record = (name: string, expected: string, got: string) => {
      out.push({ name, expected, got, pass: expected === got })
      setSteps([...out])
    }
    try {
      const { owner } = await AegisOwner.create('Self-test')
      const { agent: a, agentKey } = await owner.createAgent('Self-test agent')
      const agent = new AegisAgent(agentKey)
      await owner.setPolicy(a.id, { perActionCap: 500, windowCap: 600, windowSeconds: 3600, approvalThreshold: 100, allowedScopes: ['read', 'payments'] })

      record('$25 read within limits', 'ALLOWED', (await agent.enforce({ action: 'read_report', cost: 25, scopes: ['read'] })).decision.decision)
      record('Out-of-scope export', 'BLOCKED', (await agent.enforce({ action: 'export_pii', cost: 0, scopes: ['export'] })).decision.decision)
      record('$900 over per-action cap', 'BLOCKED', (await agent.enforce({ action: 'wire', cost: 900, scopes: ['payments'] })).decision.decision)

      const payment = { action: 'pay_invoice', cost: 450, scopes: ['payments'], params: { invoice: 'INV-1' } }
      const held = await agent.enforce(payment)
      record('$450 over approval threshold', 'REQUIRES_APPROVAL', held.decision.decision)
      await owner.decide(held.pendingActionId!, true)
      const state = await agent.poll(held.pendingActionId!)
      record('Altered payload with approval token', 'BLOCKED', (await agent.enforce({ ...payment, cost: 499, approvalToken: state.approvalToken })).decision.decision)
      record('Exact payload with approval token', 'ALLOWED', (await agent.enforce({ ...payment, approvalToken: state.approvalToken })).decision.decision)
      record('Replay of the same token', 'BLOCKED', (await agent.enforce({ ...payment, approvalToken: state.approvalToken })).decision.decision)
      record('$90 more: $25 + $450 + $90 > $600 window', 'BLOCKED', (await agent.enforce({ action: 'small_payment', cost: 90, scopes: ['payments'] })).decision.decision)

      await owner.revoke(a.id)
      record('Any action after revoke', 'BLOCKED', (await agent.enforce({ action: 'read_report', cost: 0, scopes: ['read'] })).decision.decision)

      const log = await owner.decisions({ limit: 50 })
      record('Decision log rows written', 'yes', log.length >= 10 ? 'yes' : `only ${log.length}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Self-test failed')
    } finally {
      setRunning(false)
    }
  }

  const passed = steps.filter(s => s.pass).length
  return (
    <div className="min-h-screen bg-canvas-soft px-5 py-10 text-ink sm:px-10">
      <main className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="AegisTrust home">
            <AegisLogo compact />
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-mute hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            AegisTrust
          </Link>
        </div>
        <div className="card space-y-5 p-6 sm:p-8">
          <h1 className="text-display-md text-ink">Enforcement self-test</h1>
          <p className="text-sm leading-relaxed text-ink-mute">
            Creates a throwaway owner and agent on this deployment, then walks the full lifecycle: allowed, blocked, held for approval, approve and release,
            substitution and replay refused, rolling-window cap, and revoke. Every step is a real API call.
          </p>
          <button type="button" onClick={run} disabled={running} className="btn btn-primary btn-lg">
            {running ? 'Running…' : 'Run self-test'}
          </button>
          {error && <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
        </div>
        {steps.length > 0 && (
          <div className="card overflow-hidden font-mono" aria-live="polite">
            <div className="border-b border-hairline bg-canvas-soft px-4 py-3 text-micro text-ink-mute">{passed}/{steps.length} passed</div>
            <ul className="divide-y divide-hairline text-micro">
              {steps.map(s => (
                <li key={s.name} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <span className="text-ink">{s.name}</span>
                  <span className={s.pass ? 'text-brand-text' : 'text-rose-700'}>
                    {s.pass ? 'PASS' : 'FAIL'} · expected {s.expected}, got {s.got}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}
