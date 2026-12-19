'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { PageShell } from '../components/PageShell'
import { gateSchemaText } from '../lib/gateSchema'

const CANONICAL = 'https://aegistrust.digital'

type Tab = 'claude' | 'cursor' | 'grok'

function mcpConfig(tab: Tab, key: string) {
  const env = { AEGIS_API_KEY: key || 'aeg_agt_your_assistant_key', AEGIS_BASE_URL: CANONICAL }
  const server = { command: 'node', args: ['/absolute/path/to/aegis-mcp-bridge.mjs'], env }
  if (tab === 'cursor') return JSON.stringify({ mcpServers: { aegis: server } }, null, 2)
  if (tab === 'grok') return JSON.stringify({ mcpServers: { aegis: server } }, null, 2)
  return JSON.stringify({ mcpServers: { aegis: server } }, null, 2)
}

const developerGuides = [
  {
    title: 'ChatGPT',
    steps: [
      'Create a Custom GPT and add an Action.',
      'Press Copy Schema below and paste the schema into the Action.',
      'Choose API key, then Bearer, and paste your assistant key.',
      'Tell the GPT to ask AegisTrust before it sends, pays, or shares anything.',
    ],
  },
  {
    title: 'Claude Desktop',
    steps: [
      'Download the helper file below.',
      'Add AegisTrust as a tool in Claude Desktop.',
      'Paste your assistant key when the tool asks for it.',
    ],
  },
  {
    title: 'Cursor',
    steps: [
      'Download the helper file below.',
      'Add the AegisTrust tool in Cursor settings.',
      'Paste your assistant key, then ask Cursor to check with AegisTrust before it acts.',
    ],
  },
  {
    title: 'Grok Bot',
    steps: [
      'Download the helper file below.',
      'Add AegisTrust as a tool for Grok Bot.',
      'Paste your assistant key, and only continue when the answer is ALLOW.',
    ],
  },
  {
    title: 'Zapier, Make, and n8n',
    steps: [
      'Add a web request before Send Email, Post to Slack, or Pay Invoice.',
      'Use the address and key from the technical setup below.',
      'Continue only when the answer is ALLOW. If it says ESCALATE, wait for your OK in My rules.',
    ],
  },
  {
    title: 'Gemini',
    steps: [
      'Add a tool or webhook that runs before the real action.',
      'Use the address and key from the technical setup below.',
      'If Gemini cannot call out, AegisTrust is not in the path.',
    ],
  },
]

export function ConnectKit() {
  const [key, setKey] = useState('')
  const [tab, setTab] = useState<Tab>('claude')
  const [copied, setCopied] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ decision: string; reason: string; receiptId: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showKey, setShowKey] = useState(false)
  useEffect(() => {
    const clear = () => setKey('')
    window.addEventListener('pagehide', clear)
    return () => {
      window.removeEventListener('pagehide', clear)
      clear()
    }
  }, [])

  const gateUrl = `${CANONICAL}/api/v1/gate`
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

  const technical = (
    <div className="space-y-8">
      <div className="space-y-3">
        <h3 className="font-semibold text-ink">ChatGPT schema</h3>
        <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('schema', gateSchemaText())}>
          {copied === 'schema' ? 'Copied' : 'Copy Schema'}
        </button>
      </div>
      <div className="space-y-3">
        <h3 className="font-semibold text-ink">Claude Desktop, Cursor, and Grok Bot</h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <a href="/downloads/aegis-mcp-bridge.mjs" download className="btn btn-primary min-h-11">Download helper file</a>
          <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('bridge', `${CANONICAL}/downloads/aegis-mcp-bridge.mjs`)}>{copied === 'bridge' ? 'Copied' : 'Copy download URL'}</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {([['claude', 'Claude Desktop'], ['cursor', 'Cursor'], ['grok', 'Grok Bot']] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={`btn min-h-11 ${tab === id ? 'btn-primary' : 'btn-secondary'}`}>{label}</button>
          ))}
        </div>
        <pre className="code-block overflow-x-auto p-4 text-micro"><code>{mcpConfig(tab, shownKey)}</code></pre>
        <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('mcp', mcpConfig(tab, shownKey))}>{copied === 'mcp' ? 'Copied' : 'Copy MCP config'}</button>
      </div>
      <div className="space-y-3">
        <h3 className="font-semibold text-ink">Zapier, Make, n8n, and Gemini</h3>
        <p className="text-sm text-ink-2">POST {gateUrl}</p>
        <p className="text-sm text-ink-2">Header: Authorization: Bearer {shownKey}</p>
        <pre className="code-block overflow-x-auto p-4 text-micro"><code>{webhook}</code></pre>
        <button type="button" className="btn btn-secondary min-h-11" onClick={() => copy('hook', `POST ${gateUrl}\nAuthorization: Bearer ${shownKey}\nContent-Type: application/json\n\n${webhook}`)}>{copied === 'hook' ? 'Copied' : 'Copy webhook template'}</button>
      </div>
    </div>
  )

  return (
    <PageShell>
      <section className="border-b border-hairline">
        <div className="container-page py-12 md:py-16">
          <span className="eyebrow">Connect AI</span>
          <div className="for-everyone">
            <h1 className="mt-5 max-w-3xl text-display-lg text-ink md:text-display-xl">Protect the chats you already use.</h1>
            <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
              Download the browser helper, or pin Emergency Hard Stop to your phone. Create an assistant key in My rules first.
            </p>
          </div>
          <div className="for-developers">
            <h1 className="mt-5 max-w-3xl text-display-lg text-ink md:text-display-xl">Connect an assistant in about 2 minutes.</h1>
            <p className="mt-5 max-w-3xl text-body-lg text-ink-mute">
              AegisTrust answers when a connected assistant, the browser helper, or an automation calls the gate. Create an assistant key in My rules, then paste it here.
            </p>
          </div>
          <p className="mt-4">
            <Link href="/console" className="link">Open My rules to create an assistant key</Link>
          </p>
        </div>
      </section>

      <section className="for-everyone border-b border-hairline" data-connect="everyday">
        <div className="container-page grid max-w-3xl gap-4 py-12">
          <article className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-heading-lg text-ink">One-Click Browser Protection for Chrome, Edge, Brave & Arc</h2>
            <p className="text-sm leading-relaxed text-ink-2">
              Checks ChatGPT, Claude, Gemini, and Grok in your browser before a prompt is sent.
            </p>
            <a href="/downloads/aegis-chrome-extension.zip" download className="btn btn-primary btn-lg min-h-12 w-full">
              Download for Chrome, Edge, Brave & Arc
            </a>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
              <li>Download and unzip the file.</li>
              <li>Open your browser extensions page, turn on Developer mode, and load the unzipped folder.</li>
              <li>Click the AegisTrust Guard icon and paste your assistant key once. In My rules, add Chat and choose Allow, or Ask me first.</li>
            </ol>
            <p className="text-sm leading-relaxed text-ink-mute">
              Works on Chrome, Microsoft Edge, Brave, Arc, Opera, and Vivaldi. Safari users on iPhone, iPad, or Mac can use the Phone Kill Switch card right below.
            </p>
            <p className="text-sm leading-relaxed text-ink-mute">
              This connects in your browser because AI companies do not let an outside website log into your personal chat accounts.
            </p>
          </article>

          <article className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-heading-lg text-ink">Phone Kill Switch (Works on Vacation)</h2>
            <p className="text-sm leading-relaxed text-ink-2">
              Add My rules to your home screen, then tap Emergency Hard Stop from anywhere.
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
              <li>On your phone, open https://aegistrust.digital/console and sign in.</li>
              <li>iPhone or iPad: tap Share, then Add to Home Screen. Android: open the browser menu, then Install app or Add to Home screen.</li>
            </ol>
            <Link href="/console" className="btn btn-secondary min-h-12 w-full">Open My rules</Link>
          </article>
        </div>
      </section>

      <section className="border-b border-hairline bg-canvas-soft">
        <div className="container-page space-y-4 py-10">
          <label htmlFor="assistant-key" className="block text-sm font-medium text-ink">Assistant key (optional)</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="assistant-key" type={showKey ? 'text' : 'password'} value={key} onChange={e => setKey(e.target.value)} placeholder="aeg_agt_..." autoComplete="off" className="field min-h-11 flex-1 font-mono" />
            <button type="button" className="btn btn-secondary min-h-11" onClick={() => setShowKey(open => !open)} aria-pressed={showKey}>
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
          <p className="text-sm text-ink-mute">Paste your key to test live. Cleared when you leave this page.</p>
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
        </div>
      </section>

      <section className="for-developers" data-connect="developers">
        <div className="container-page space-y-8 py-12">
          <div>
            <h2 className="text-heading-lg text-ink">Manual assistant setup</h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {developerGuides.map(card => (
                <li key={card.title} className="card p-5">
                  <h3 className="font-semibold text-ink">{card.title}</h3>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
                    {card.steps.map(step => <li key={step}>{step}</li>)}
                  </ol>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            <h2 className="text-heading-lg text-ink">Technical setup</h2>
            {technical}
          </div>
        </div>
      </section>
    </PageShell>
  )
}
