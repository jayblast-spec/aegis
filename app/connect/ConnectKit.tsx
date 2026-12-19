'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { PageShell } from '../components/PageShell'

const AGENT_KEY = 'aegis.agentKey'
const OWNER_KEY = 'aegis.ownerKey'

type Tab = 'claude' | 'cursor' | 'grok'

function mcpConfig(tab: Tab, key: string, base: string) {
  const env = { AEGIS_API_KEY: key || 'aeg_agt_your_assistant_key', AEGIS_BASE_URL: base }
  const server = { command: 'node', args: ['/absolute/path/to/aegis-mcp-bridge.mjs'], env }
  if (tab === 'cursor') return JSON.stringify({ mcpServers: { aegis: server } }, null, 2)
  if (tab === 'grok') return JSON.stringify({ mcpServers: { aegis: server } }, null, 2)
  return JSON.stringify({ mcpServers: { aegis: server } }, null, 2)
}

export function ConnectKit() {
  const [key, setKey] = useState('')
  const [tab, setTab] = useState<Tab>('claude')
  const [copied, setCopied] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ decision: string; reason: string; receiptId: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [origin, setOrigin] = useState('https://aegistrust.digital')

  useEffect(() => {
    setOrigin(window.location.origin)
    try {
      const stored = window.localStorage.getItem(AGENT_KEY)
      if (stored) setKey(stored)
    } catch {
      /* private mode */
    }
  }, [])

  const specUrl = `${origin}/openapi.json`
  const gateUrl = `${origin}/api/v1/gate`
  const shownKey = key.trim() || 'aeg_agt_your_assistant_key'
  const webhook = useMemo(() => JSON.stringify({
    action: 'send_email',
    cost: 0,
    scopes: ['email'],
    params: { to: 'client@example.com' },
  }, null, 2), [])

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
    } catch {
      setCopied('')
    }
  }

  async function testLive() {
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      const assistantKey = key.trim()
      if (!assistantKey.startsWith('aeg_agt_')) throw new Error('Paste the assistant key that starts with aeg_agt_. The sign-in key cannot call the gate.')
      try { window.localStorage.setItem(AGENT_KEY, assistantKey) } catch { /* local only */ }
      const res = await fetch('/api/v1/gate', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${assistantKey}` },
        body: JSON.stringify({ action: 'connection_test', cost: 0, scopes: ['read'] }),
      })
      const body = await res.json()
      if (!body.decision) throw new Error(body.error || 'The gate did not return a decision.')
      setResult({ decision: body.decision, reason: body.reason, receiptId: body.receiptId })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The test did not finish.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell>
      <section className="border-b border-hairline">
        <div className="container-page py-12 md:py-16">
          <span className="eyebrow">Connect AI</span>
          <h1 className="mt-5 max-w-3xl text-display-lg text-ink md:text-display-xl">Connect an assistant in about 2 minutes.</h1>
          <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
            AegisTrust does not watch ChatGPT, Claude, Gemini, or Grok on its own. It answers only when that assistant, or an automation you set up, calls the gate before it acts. Create an assistant key in My rules, then paste it here. The key stays in this browser.
          </p>
          <p className="mt-4">
            <Link href="/console" className="link">Open My rules to create an assistant key</Link>
          </p>
        </div>
      </section>

      <section className="border-b border-hairline bg-canvas-soft">
        <div className="container-page space-y-4 py-10">
          <label htmlFor="assistant-key" className="block text-sm font-medium text-ink">Assistant key (optional, stored only in this browser)</label>
          <input id="assistant-key" value={key} onChange={e => setKey(e.target.value)} placeholder="aeg_agt_..." autoComplete="off" className="field min-h-11 font-mono" />
          <p className="text-sm text-ink-mute">This is the key shown once when you add an assistant. It is not the sign-in key. Nothing on this page sends the key anywhere except the live test below, which calls this site&apos;s own gate.</p>
          <button type="button" onClick={testLive} disabled={busy} className="btn btn-primary btn-lg min-h-11 w-full sm:w-auto">Test My Connection Live</button>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          {result && (
            <div role="status" className="card space-y-2 p-4">
              <p className="text-lg font-semibold text-ink">{result.decision}</p>
              <p className="text-sm text-ink-2">{result.reason}</p>
              <p className="text-sm text-ink-mute">Receipt {result.receiptId}</p>
              <Link href={`/ledger?receipt=${encodeURIComponent(result.receiptId)}`} className="link">View this receipt in History</Link>
            </div>
          )}
          <p className="text-sm text-ink-mute">The test asks to do <code>connection_test</code> under the <code>read</code> job. If that job is not allowed yet, a DENY can still mean the connection works and the rule said no. Turn on Emergency Hard Stop in My rules, test again, and the answer should be DENY.</p>
        </div>
      </section>

      <section className="border-b border-hairline">
        <div className="container-page space-y-4 py-12">
          <h2 className="text-heading-lg text-ink">ChatGPT Custom GPT Action</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
            <li>Open the GPT editor and add an Action.</li>
            <li>Import the spec from the URL below.</li>
            <li>Set authentication to API key, Bearer, and paste the assistant key.</li>
            <li>Tell the GPT to call checkAction before it sends, pays, or shares anything.</li>
          </ol>
          <div className="flex flex-col gap-2 sm:flex-row">
            <code className="code-block flex-1 break-all p-3 text-micro">{specUrl}</code>
            <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('spec', specUrl)}>{copied === 'spec' ? 'Copied' : 'Copy Spec URL'}</button>
          </div>
        </div>
      </section>

      <section className="border-b border-hairline">
        <div className="container-page space-y-4 py-12">
          <h2 className="text-heading-lg text-ink">Claude Desktop, Cursor, and Grok Bot</h2>
          <p className="text-sm leading-relaxed text-ink-2">Download the bridge, put it somewhere permanent, and point the MCP client at that file. Set AEGIS_BASE_URL to this site while you test a preview.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href="/downloads/aegis-mcp-bridge.mjs" download className="btn btn-primary min-h-11">Download aegis-mcp-bridge.mjs</a>
            <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('bridge', `${origin}/downloads/aegis-mcp-bridge.mjs`)}>{copied === 'bridge' ? 'Copied' : 'Copy download URL'}</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {([['claude', 'Claude Desktop'], ['cursor', 'Cursor'], ['grok', 'Grok Bot']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={`btn min-h-11 ${tab === id ? 'btn-primary' : 'btn-secondary'}`}>{label}</button>
            ))}
          </div>
          <pre className="code-block overflow-x-auto p-4 text-micro"><code>{mcpConfig(tab, shownKey, origin)}</code></pre>
          <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('mcp', mcpConfig(tab, shownKey, origin))}>{copied === 'mcp' ? 'Copied' : 'Copy MCP config'}</button>
        </div>
      </section>

      <section className="border-b border-hairline">
        <div className="container-page space-y-6 py-12">
          <h2 className="text-heading-lg text-ink">Zapier, Make, and n8n</h2>
          <p className="text-sm leading-relaxed text-ink-2">Put this HTTP step in front of Send Email, Post to Slack, or Pay Invoice. Continue only when the decision is ALLOW.</p>
          {[
            ['Gmail or email', 'send_email', 'email'],
            ['Slack', 'post_slack', 'slack'],
            ['Calendar', 'create_event', 'calendar'],
            ['Stripe or a payment', 'pay_invoice', 'payments'],
          ].map(([title, action, scope]) => (
            <article key={title} className="card space-y-2 p-4">
              <h3 className="font-semibold text-ink">{title}</h3>
              <p className="text-sm text-ink-2">POST {gateUrl}</p>
              <p className="text-sm text-ink-2">Header: Authorization: Bearer {shownKey}</p>
              <pre className="code-block overflow-x-auto p-3 text-micro"><code>{JSON.stringify({ action, cost: 0, scopes: [scope] }, null, 2)}</code></pre>
              <p className="text-sm text-ink-2">Filter: continue only if decision equals ALLOW. ESCALATE waits for you in My rules. DENY stops the automation.</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="container-page space-y-4 py-12">
          <h2 className="text-heading-lg text-ink">Gemini and any webhook-capable AI</h2>
          <p className="text-sm leading-relaxed text-ink-2">Add a tool or webhook that runs before the real action. If the tool cannot call out, AegisTrust is not in the path.</p>
          <pre className="code-block overflow-x-auto p-4 text-micro"><code>{`POST ${gateUrl}
Authorization: Bearer ${shownKey}
Content-Type: application/json

${webhook}`}</code></pre>
          <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('hook', `POST ${gateUrl}\nAuthorization: Bearer ${shownKey}\nContent-Type: application/json\n\n${webhook}`)}>{copied === 'hook' ? 'Copied' : 'Copy webhook template'}</button>
          <p className="text-sm text-ink-mute">A signed-in owner key is stored as {OWNER_KEY} for My rules. The gate itself needs the assistant key.</p>
        </div>
      </section>
    </PageShell>
  )
}
