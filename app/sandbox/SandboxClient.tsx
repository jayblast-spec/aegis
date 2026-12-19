'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Apple, BarChart2, Bot, BrainCircuit, Building2, Calendar, CalendarPlus, CheckCircle, CheckCircle2, Compass, CreditCard, DollarSign, Download, Eye,
  FilePlus, Folder, Info, InfinityIcon, LayoutGrid, Lock, Mail, Mic, Power, Send, Settings2, ShieldAlert, Sliders, Smartphone, Sparkles, Terminal,
  Users, Waves, Wind, XCircle, Zap, type LucideIcon,
} from 'lucide-react'
import { ServerLogPanel } from '../components/ServerLogPanel'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { getAgentPresets, type AgentPreset, type ScopeConfig } from '../lib/agentPresets'
import { loadSandbox, saveSandbox } from '../lib/sandboxStore'
import { plainBlockedReason } from '../lib/plainLanguage'
import { careToTrigger, resolveScenario, sandboxPolicy, scopesFor, storyToRequest, STORIES, type HelpId, type CareId, type Story } from '../lib/sandboxScenarios'
import { EveryonePanel, type PracticeVerdict } from './EveryonePanel'
import { AegisAgent, AegisError, AegisOwner, type DecisionLogEntry, type EnforceRequest } from '@/lib/aegisSDK'

type AgentDef = { id: string; label: string; icon: string }
type LogLine = { text: string; tone: 'muted' | 'ok' | 'warn' | 'danger' }

const agentIcons: Record<string, LucideIcon> = {
  bot: Bot,
  sparkles: Sparkles,
  'brain-circuit': BrainCircuit,
  'layout-grid': LayoutGrid,
  apple: Apple,
  infinity: InfinityIcon,
  compass: Compass,
  'building-2': Building2,
  zap: Zap,
  mic: Mic,
  smartphone: Smartphone,
  wind: Wind,
  waves: Waves,
  'dollar-sign': DollarSign,
}

// Known agentic AI products, kept broad on purpose. Add more here as new
// agents ship, or use "Add another agent" in the sandbox UI to register one
// at runtime. The selector, delegation, and kill-switch flow all work off
// this list generically, with no per-agent code required either way.
const defaultAgents: AgentDef[] = [
  { id: 'practice', label: 'Sample assistant (for practice)', icon: 'bot' },
  { id: 'inbox-sample', label: 'Inbox helper (sample, for practice)', icon: 'sparkles' },
  { id: 'bills-sample', label: 'Bills helper (sample, for practice)', icon: 'dollar-sign' },
  { id: 'openai-operator', label: 'OpenAI Operator / ChatGPT Agent (practice)', icon: 'bot' },
  { id: 'gemini', label: 'Google Gemini (practice)', icon: 'sparkles' },
  { id: 'claude', label: 'Anthropic Claude (practice)', icon: 'brain-circuit' },
  { id: 'copilot', label: 'Microsoft Copilot (practice)', icon: 'layout-grid' },
  { id: 'apple-intelligence', label: 'Apple Intelligence (practice)', icon: 'apple' },
  { id: 'meta-ai', label: 'Meta AI (practice)', icon: 'infinity' },
  { id: 'perplexity-comet', label: 'Perplexity Comet (practice)', icon: 'compass' },
  { id: 'agentforce', label: 'Salesforce Agentforce (practice)', icon: 'building-2' },
  { id: 'grok', label: 'xAI Grok (practice)', icon: 'zap' },
  { id: 'amazon-alexa', label: 'Amazon Alexa+ (practice)', icon: 'mic' },
  { id: 'samsung-bixby', label: 'Samsung Bixby (practice)', icon: 'smartphone' },
  { id: 'mistral-le-chat', label: 'Mistral Le Chat (practice)', icon: 'wind' },
  { id: 'deepseek', label: 'DeepSeek (practice)', icon: 'waves' },
  { id: 'finagent', label: 'Autonomous Finance Agent (practice)', icon: 'dollar-sign' },
]

type ScopeKey = keyof ScopeConfig

const scopeGroups: { title: string; items: { key: ScopeKey; label: string; icon: LucideIcon }[] }[] = [
  {
    title: 'Communication',
    items: [
      { key: 'email_read', label: 'Email read', icon: Mail },
      { key: 'email_send', label: 'Email send', icon: Send },
      { key: 'calendar_read', label: 'Calendar read', icon: Calendar },
      { key: 'calendar_write', label: 'Calendar write', icon: CalendarPlus },
    ],
  },
  {
    title: 'Storage & Files',
    items: [
      { key: 'drive_read', label: 'Drive read', icon: Folder },
      { key: 'drive_write', label: 'Drive write', icon: FilePlus },
    ],
  },
  {
    title: 'Finance & Transactions',
    items: [
      { key: 'banking_read', label: 'Banking read', icon: Eye },
      { key: 'banking_transfer', label: 'Banking transfer', icon: CreditCard },
      { key: 'payment_processing', label: 'Payment processing', icon: Zap },
    ],
  },
  {
    title: 'Analytics & Insights',
    items: [
      { key: 'analytics_read', label: 'Analytics read', icon: BarChart2 },
      { key: 'analytics_modify', label: 'Analytics modify', icon: Sliders },
    ],
  },
  {
    title: 'Sensitive Data',
    items: [
      { key: 'customer_data_view', label: 'Customer data view', icon: Users },
      { key: 'customer_data_export', label: 'Customer data export', icon: Download },
      { key: 'vendor_apis_read', label: 'Vendor APIs read', icon: Lock },
    ],
  },
]

export function SandboxClient() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const scenarioKey = searchParams.get('scenario')
  const [agentList, setAgentList] = useState<AgentDef[]>(defaultAgents)
  const [agent, setAgent] = useState<string>('practice')
  const [customAgentName, setCustomAgentName] = useState('')
  const currentAgent = agentList.find(a => a.id === agent) ?? agentList[0]
  const [spending, setSpending] = useState(1000)
  const [scopes, setScopes] = useState<ScopeConfig>(() => scopesFor('everyday'))
  const [approvalTrigger, setApprovalTrigger] = useState('100')
  const [log, setLog] = useState<LogLine[]>([{ text: '// Ready. Each action below is a real call to the live /api/enforce endpoint.', tone: 'muted' }])
  const [banner, setBanner] = useState<{ text: string; tone: 'idle' | 'ok' | 'warn' | 'danger' }>({ text: 'Waiting for agent action...', tone: 'idle' })
  const [verdict, setVerdict] = useState<PracticeVerdict | null>(null)
  const [highlight, setHighlight] = useState<string | null>(null)
  const [scenarioNote, setScenarioNote] = useState<string | null>(null)
  const [approval, setApproval] = useState<{ open: boolean; desc: string }>({ open: false, desc: '' })
  const [held, setHeld] = useState<{ actionId: string; agentKey: string; req: EnforceRequest } | null>(null)
  const [killed, setKilled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [clock, setClock] = useState('')
  const [serverLog, setServerLog] = useState<DecisionLogEntry[]>([])

  useEffect(() => {
    setClock(new Date().toLocaleTimeString('en-US', { hour12: true }))
    const t = setInterval(() => setClock(new Date().toLocaleTimeString('en-US', { hour12: true })), 1000)
    return () => clearInterval(t)
  }, [])

  const refreshServerLog = useCallback(async () => {
    const s = loadSandbox()
    if (!s) return
    try {
      setServerLog(await new AegisOwner(s.ownerKey).decisions({ limit: 30 }))
    } catch {
      /* log panel is best-effort */
    }
  }, [])

  useEffect(() => {
    refreshServerLog()
  }, [refreshServerLog])

  useEffect(() => {
    const next = resolveScenario(scenarioKey)
    if (!next) return
    setScopes(scopesFor(next.help))
    setApprovalTrigger(careToTrigger(next.care))
    setSpending(next.spending)
    setHighlight(next.highlight)
    setScenarioNote(next.note)
    setVerdict(null)
  }, [scenarioKey])

  // Form validation state
  const [validation, setValidation] = useState<{ field: string; message: string } | null>(null)

  // Apply preset configuration
  const applyPreset = (preset: AgentPreset) => {
    setSpending(preset.spending)
    setScopes(preset.scopes)
    setApprovalTrigger(preset.approvalTrigger)
    setBanner({ text: `Preset applied: ${preset.name}`, tone: 'ok' })
    setLog(prev => [...prev, { text: `// Applied preset: ${preset.name}: ${preset.description}`, tone: 'ok' }])
    setValidation(null)
  }

  // Handle spending validation
  const handleSpendingChange = (value: number) => {
    if (value < 50) {
      setValidation({ field: 'spending', message: 'Minimum spending is $50' })
      return
    }
    if (value > 2000) {
      setValidation({ field: 'spending', message: 'Maximum spending is $2,000' })
      return
    }
    setValidation(null)
    setSpending(value)
  }

  // Keyboard shortcuts
  useKeyboardShortcuts({
    '?': () => {
      setLog(prev => [...prev, { text: '// Available shortcuts: R=Reset sandbox controls', tone: 'muted' }])
    },
    'r': () => resetControls(),
  })

  function timestamp() {
    return new Date().toLocaleTimeString('en-US', { hour12: true })
  }

  /** Creates (once per browser) a throwaway owner, and one AegisTrust agent per sandbox agent. */
  async function ensureSandboxAgent(def: AgentDef, allowCreate: boolean): Promise<{ owner: AegisOwner; agentId: string; agentKey: string }> {
    let s = loadSandbox()
    if (s) {
      try {
        await new AegisOwner(s.ownerKey).listAgents()
      } catch (err) {
        if (err instanceof AegisError && err.status === 401) s = null
        else throw err
      }
    }
    if (!s) {
      const created = await AegisOwner.create('Sandbox visitor')
      s = { ownerKey: created.ownerKey, agents: {} }
      saveSandbox(s)
    }
    const owner = new AegisOwner(s.ownerKey)
    if (!s.agents[def.id]) {
      if (!allowCreate) throw new Error(`Kill switch is on: no key exists for ${def.label} and none will be issued until you restore access`)
      const { agent: a, agentKey } = await owner.createAgent(def.label.slice(0, 80))
      s = { ...s, agents: { ...s.agents, [def.id]: { id: a.id, key: agentKey } } }
      saveSandbox(s)
    }
    return { owner, agentId: s.agents[def.id].id, agentKey: s.agents[def.id].key }
  }

  function resetControls() {
    if (killed) {
      const s = loadSandbox()
      if (s) saveSandbox({ ...s, agents: {} })
      setKilled(false)
    }
    setAgent('practice')
    setSpending(1000)
    setApprovalTrigger('100')
    setScopes(scopesFor('everyday'))
    setHighlight(null)
    setScenarioNote(null)
    setVerdict(null)
    setValidation(null)
    setLog([{ text: '// Sandbox controls reset.', tone: 'muted' }])
    setBanner({ text: 'Sandbox reset', tone: 'ok' })
    if (scenarioKey) router.replace(pathname)
  }

  async function runAction(action: Story) {
    if (busy) return
    setBusy(true)
    const t = timestamp()
    try {
      const { owner, agentId, agentKey } = await ensureSandboxAgent(currentAgent, !killed)
      // Revoked agents keep their (dead) key so you can watch the server block them; policy edits are skipped.
      if (!killed) {
        await owner.setPolicy(agentId, sandboxPolicy(scopes, approvalTrigger, spending))
      }
      const req = storyToRequest(action)
      setLog(l => [...l, { text: `[${t}] ${currentAgent.label} → POST /api/v1/gate "${action.label}"`, tone: 'muted' }])
      const gateRes = await fetch('/api/v1/gate', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${agentKey}` }, body: JSON.stringify(req) })
      const gateBody = await gateRes.json()
      if (!gateBody.decision) throw new Error(gateBody.error || 'gate failed')
      const result = { reason: gateBody.reason as string, pendingActionId: gateBody.pendingActionId as string | undefined, decision: { decision: gateBody.decision === 'ALLOW' ? 'ALLOWED' : gateBody.decision === 'ESCALATE' ? 'REQUIRES_APPROVAL' : 'BLOCKED' } }
      const verdict = result.decision.decision
      if (verdict === 'ALLOWED') {
        setLog(l => [...l, { text: `[${t}] ALLOW: ${result.reason} receipt ${gateBody.receiptId}`, tone: 'ok' }])
        setBanner({ text: `Allowed: ${action.label}`, tone: 'ok' })
        setVerdict({
          tone: 'allowed',
          title: 'Allowed',
          meaning: 'This fits the rules you set, so a connected assistant could go ahead. In this practice room, nothing was sent and no money moved.',
          hint: 'Try a story that spends money, or make the rules stricter and run this again.',
          actionId: action.id,
          raw: result.reason,
        })
      } else if (verdict === 'REQUIRES_APPROVAL' && result.pendingActionId) {
        const pendingId = result.pendingActionId
        setHeld({ actionId: pendingId, agentKey, req })
        setLog(l => [...l, { text: `[${t}] ESCALATE: ${result.reason} Pending action ${pendingId.slice(0, 8)}… queued for you. Receipt ${gateBody.receiptId}`, tone: 'warn' }])
        setBanner({ text: 'Held for your approval', tone: 'warn' })
        setApproval({ open: true, desc: `${currentAgent.label} requested "${action.label}" ($${(req.cost ?? 0).toFixed(2)}). The server is holding it until you decide.` })
        setVerdict({
          tone: 'held',
          title: 'Needs your OK',
          meaning: 'AegisTrust did not let it happen. It is waiting for you. Saying yes allows this exact request once. Saying no stops it.',
          hint: 'Check the amount and what it would do before you say yes.',
          actionId: action.id,
          raw: result.reason,
        })
      } else {
        setLog(l => [...l, { text: `[${t}] DENY: ${result.reason} receipt ${gateBody.receiptId}`, tone: 'danger' }])
        setBanner({ text: `Blocked: ${action.label}`, tone: 'danger' })
        setVerdict({
          tone: 'stopped',
          title: 'Stopped',
          meaning: plainBlockedReason(result.reason),
          hint: 'If this should have been allowed, change a step and try again. If it was a trick, leave the rule as it is.',
          actionId: action.id,
          raw: result.reason,
        })
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'enforcement check failed'
      setLog(l => [...l, { text: `[${t}] ERROR: ${msg}`, tone: 'danger' }])
      setBanner({ text: 'Enforcement error', tone: 'danger' })
      setVerdict({
        tone: 'error',
        title: 'No answer yet',
        meaning: 'The practice room could not get an answer, so nothing was allowed.',
        hint: 'Try the story again in a moment.',
        actionId: action.id,
        raw: msg,
      })
    } finally {
      setBusy(false)
      refreshServerLog()
    }
  }

  async function decide(approved: boolean) {
    const s = loadSandbox()
    if (!held || !s) return
    setBusy(true)
    const t = timestamp()
    try {
      await new AegisOwner(s.ownerKey).decide(held.actionId, approved)
      if (!approved) {
        setLog(l => [...l, { text: `[${t}] You denied it. The held action can never be released.`, tone: 'danger' }])
        setBanner({ text: 'Denied by you', tone: 'danger' })
        setVerdict({
          tone: 'stopped',
          title: 'Stopped',
          meaning: 'You said no. This request cannot go ahead.',
          hint: 'If you want a different outcome, change the rules and run the story again.',
          actionId: verdict?.actionId ?? null,
          raw: 'Denied by you',
        })
      } else {
        setLog(l => [...l, { text: `[${t}] You approved it. The agent now polls for its single-use release token…`, tone: 'ok' }])
        const agentClient = new AegisAgent(held.agentKey)
        const state = await agentClient.poll(held.actionId)
        if (state.approvalToken) {
          const released = await agentClient.enforce({ ...held.req, approvalToken: state.approvalToken })
          setLog(l => [...l, { text: `[${t}] ${released.allowed ? '200 RELEASED' : '403 BLOCKED'}: ${released.reason}`, tone: released.allowed ? 'ok' : 'danger' }])
          const replay = await agentClient.enforce({ ...held.req, approvalToken: state.approvalToken })
          setLog(l => [...l, { text: `[${t}] Replay of the same token → ${replay.decision.decision}: ${replay.reason}`, tone: replay.allowed ? 'warn' : 'muted' }])
          setBanner({ text: released.allowed ? 'Approved and released once' : 'Release blocked', tone: released.allowed ? 'ok' : 'danger' })
          setVerdict({
            tone: released.allowed ? 'allowed' : 'stopped',
            title: released.allowed ? 'Allowed' : 'Stopped',
            meaning: released.allowed
              ? 'You said yes. AegisTrust released this exact request once. A second use of that yes is refused.'
              : plainBlockedReason(released.reason),
            hint: released.allowed ? 'That yes cannot be used again.' : 'The release was refused. The request did not go ahead.',
            actionId: verdict?.actionId ?? null,
            raw: released.reason,
          })
        } else {
          setLog(l => [...l, { text: `[${t}] Action is ${state.status}; nothing to release.`, tone: 'warn' }])
        }
      }
    } catch (e) {
      setLog(l => [...l, { text: `[${t}] ERROR: ${e instanceof Error ? e.message : 'decision failed'}`, tone: 'danger' }])
    } finally {
      setApproval({ open: false, desc: '' })
      setHeld(null)
      setBusy(false)
      refreshServerLog()
    }
  }

  async function killSwitch() {
    const s = loadSandbox()
    const t = timestamp()
    if (!s) {
      setLog(l => [...l, { text: `[${t}] No sandbox agents exist yet; nothing to revoke.`, tone: 'muted' }])
      return
    }
    setBusy(true)
    try {
      const revoked = await new AegisOwner(s.ownerKey).revokeAll()
      setKilled(true)
      setApproval({ open: false, desc: '' })
      setHeld(null)
      setLog(l => [...l, { text: `[${t}] KILL SWITCH: ${revoked.length} agent key(s) revoked on the server. Try an action: /api/enforce now returns 403.`, tone: 'danger' }])
      setBanner({ text: 'All sandbox agents revoked', tone: 'danger' })
    } catch (e) {
      setLog(l => [...l, { text: `[${t}] ERROR: ${e instanceof Error ? e.message : 'revoke failed'}`, tone: 'danger' }])
    } finally {
      setBusy(false)
      refreshServerLog()
    }
  }

  function restoreAccess() {
    const s = loadSandbox()
    // Revoked keys stay revoked forever; restoring means issuing fresh agents.
    if (s) saveSandbox({ ...s, agents: {} })
    setKilled(false)
    setLog(l => [...l, { text: `[${timestamp()}] Fresh agent keys will be issued on the next action. The revoked keys stay dead.`, tone: 'muted' }])
  }

  // Tones for the dark log surface (all AA on #1c1c1c).
  const toneClass: Record<string, string> = { muted: 'text-gray-400', ok: 'text-emerald-400', warn: 'text-amber-300', danger: 'text-rose-400' }
  const enabledCount = Object.entries(scopes).filter(([, v]) => v).length

  const practiceIds = new Set(['practice', 'inbox-sample', 'bills-sample'])
  const everyoneAgents = agentList.filter(item => practiceIds.has(item.id) || item.id === agent || item.id.startsWith('custom-'))

  return (
    <>
      <div className="for-everyone bg-canvas-soft">
        <EveryonePanel
          agents={everyoneAgents}
          agentId={agent}
          onAgent={setAgent}
          customName={customAgentName}
          onCustomName={setCustomAgentName}
          onAddCustom={() => {
            const label = customAgentName.trim()
            if (!label) return
            const id = `custom-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`
            setAgentList(list => [...list, { id, label: `${label} (sample, for practice)`, icon: 'bot' }])
            setAgent(id)
            setCustomAgentName('')
          }}
          scopes={scopes}
          onHelp={(id: HelpId) => setScopes(scopesFor(id))}
          approvalTrigger={approvalTrigger}
          onCare={(id: CareId) => setApprovalTrigger(careToTrigger(id))}
          spending={spending}
          onSpending={handleSpendingChange}
          spendingError={validation?.field === 'spending' ? validation.message : null}
          stories={STORIES}
          highlight={highlight}
          scenarioNote={scenarioNote}
          onRun={runAction}
          busy={busy}
          killed={killed}
          onStop={killSwitch}
          onStartOver={resetControls}
          onRestore={restoreAccess}
          verdict={verdict}
          onYes={() => decide(true)}
          onNo={() => decide(false)}
          log={log}
          clock={clock}
          serverLog={serverLog}
        />
      </div>
      <section className="for-developers bg-canvas-soft">
        <div className="container-page space-y-6 py-10 md:py-14">
          {/* Kill switch */}
          <div className="card flex flex-col gap-4 p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-sm text-ink-2">The sandbox below talks to the live enforcement API. On your first action it creates a throwaway owner account and one API key per agent you try, kept in this browser. The kill switch revokes those keys on the server, so every later call is refused there, not just greyed out here.</p>
              <p className="text-micro text-ink-mute">Want your own durable account, agent keys and approval queue? Use the <Link href="/console" className="link">owner console</Link>.</p>
            </div>
            <button type="button" onClick={killed ? restoreAccess : killSwitch} disabled={busy} className={`btn btn-lg shrink-0 ${killed ? 'btn-secondary' : 'btn-danger'}`}>
              <Power className="h-5 w-5" aria-hidden="true" />
              <span>{killed ? 'Issue Fresh Agent Keys' : 'Revoke All Agent Access (server-side)'}</span>
            </button>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* 1. Configure */}
            <div className="card space-y-6 p-5 sm:p-6 lg:col-span-5">
              <h2 className="flex items-center gap-2 border-b border-hairline pb-4 text-heading-md text-ink">
                <Settings2 className="h-5 w-5 text-brand-text" aria-hidden="true" />
                1. Select agent &amp; set boundaries
              </h2>

              <div className="space-y-2" role="group" aria-labelledby="target-agent-label">
                <p id="target-agent-label" className="field-label">Target AI agent</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {agentList.map(a => {
                    const Icon = agentIcons[a.icon] ?? Bot
                    const selected = agent === a.id
                    return (
                      <button
                        type="button"
                        key={a.id}
                        onClick={() => setAgent(a.id)}
                        aria-pressed={selected}
                        className={`flex flex-col items-center gap-2 rounded-md border p-3 text-center text-micro transition-colors ${selected ? 'border-brand-text bg-brand-tint text-ink' : 'border-hairline bg-canvas text-ink-mute hover:border-hairline-strong hover:text-ink'}`}
                      >
                        <Icon className={`h-5 w-5 ${selected ? 'text-brand-text' : ''}`} aria-hidden="true" />
                        {a.label}
                      </button>
                    )
                  })}
                </div>
                <div className="flex gap-2 pt-1">
                  <label htmlFor="custom-agent" className="sr-only">Add another agent by name</label>
                  <input
                    id="custom-agent"
                    type="text"
                    value={customAgentName}
                    onChange={e => setCustomAgentName(e.target.value)}
                    placeholder="Add another agent by name…"
                    className="field flex-1 text-micro"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const label = customAgentName.trim()
                      if (!label) return
                      const id = `custom-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`
                      setAgentList(list => [...list, { id, label, icon: 'bot' }])
                      setAgent(id)
                      setCustomAgentName('')
                    }}
                    className="btn btn-secondary"
                  >
                    + Add
                  </button>
                </div>
                <p className="text-[11px] text-ink-mute">These names are sample assistants for practice. AegisTrust does not connect to ChatGPT, Gemini, or any other assistant unless that product calls AegisTrust. Any name can be added, granted access, and revoked the same way.</p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="spending" className="field-label">Daily spending limit</label>
                  <span className="font-mono text-sm font-semibold text-brand-text">${spending} / day</span>
                </div>
                <input id="spending" type="range" min={50} max={2000} step={50} value={spending} onChange={e => handleSpendingChange(Number(e.target.value))} className="h-2 w-full cursor-pointer accent-[#047857]" />
                <div className="flex justify-between font-mono text-[11px] text-ink-mute" aria-hidden="true">
                  <span>$50</span><span>$1,000</span><span>$2,000</span>
                </div>
                {validation?.field === 'spending' && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-micro text-rose-700" role="alert">
                    {validation.message}
                  </motion.p>
                )}
              </div>

              <div className="space-y-3 border-t border-hairline pt-5">
                <p className="field-label">Quick Presets</p>
                <div className="grid grid-cols-2 gap-2">
                  {getAgentPresets().map(preset => (
                    <button
                      type="button"
                      key={preset.id}
                      onClick={() => applyPreset(preset)}
                      className="rounded-md border border-hairline bg-canvas px-3 py-2 text-left text-micro transition-colors hover:border-brand-text hover:bg-brand-tint"
                    >
                      <div className="font-medium text-ink">{preset.name}</div>
                      <div className="mt-0.5 text-[11px] text-ink-mute">${preset.spending}/day</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-hairline pt-5">
              <fieldset>
                <legend className="field-label mb-3">Permitted scope isolation</legend>
                <div className="max-h-[400px] space-y-4 overflow-y-auto pr-2">
                  {scopeGroups.map(group => (
                    <div key={group.title} className="space-y-2">
                      <div className="px-1 text-[11px] font-medium uppercase tracking-wide text-ink-mute">{group.title}</div>
                      {group.items.map(item => {
                        const Icon = item.icon
                        return (
                          <label key={item.key} className="flex cursor-pointer items-center justify-between rounded-md border border-hairline bg-canvas px-3 py-2.5 transition-colors hover:border-hairline-strong">
                            <span className="flex items-center gap-2 text-micro text-ink-2">
                              <Icon className="h-3.5 w-3.5 text-ink-mute" aria-hidden="true" />
                              {item.label}
                            </span>
                            <input type="checkbox" checked={scopes[item.key]} onChange={e => setScopes({ ...scopes, [item.key]: e.target.checked })} className="h-4 w-4 accent-[#047857]" />
                          </label>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </fieldset>
              </div>

              <div className="space-y-2 pt-1">
                <label htmlFor="approval-trigger" className="field-label">Mandatory approval trigger</label>
                <select id="approval-trigger" value={approvalTrigger} onChange={e => setApprovalTrigger(e.target.value)} className="field font-mono">
                  <option value="100">Any action over $100.00</option>
                  <option value="500">Any action over $500.00</option>
                  <option value="always">Require approval for all actions</option>
                </select>
              </div>

              <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-brand-tint px-3 py-2 font-mono text-micro text-brand-text">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="overflow-hidden text-ellipsis">Boundaries set for {currentAgent.label}: ${spending}/day · {enabledCount} scope{enabledCount !== 1 ? 's' : ''} · approval {approvalTrigger === 'always' ? 'on every action' : `over $${approvalTrigger}`}</span>
              </div>
            </div>

            {/* 2. Act */}
            <div className="space-y-6 lg:col-span-7">
              <div className="card space-y-6 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
                  <h2 className="flex items-center gap-2 text-heading-md text-ink">
                    <Terminal className="h-5 w-5 text-brand-text" aria-hidden="true" />
                    2. Send agent actions
                  </h2>
                  <span className={`rounded-xs border px-2 py-1 font-mono text-micro ${killed ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-brand-tint text-brand-text'}`}>{killed ? 'Agents revoked' : 'Live API'}</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {STORIES.map((a, idx) => (
                    <motion.button
                      type="button"
                      key={a.id}
                      onClick={() => runAction(a)}
                      disabled={busy}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.08, duration: 0.25, ease: 'easeOut' }}
                      className={`rounded-md border p-3 text-left transition-colors disabled:opacity-50 ${a.kind === 'malicious' ? 'border-rose-200 bg-rose-50/60 hover:border-rose-300 hover:bg-rose-50' : 'border-hairline bg-canvas hover:border-hairline-strong hover:bg-canvas-soft'}`}
                    >
                      <div className={`mb-1 font-mono text-micro ${a.kind === 'malicious' ? 'text-rose-700' : a.kind === 'financial' ? 'text-amber-800' : 'text-ink-mute'}`}>{a.kind === 'malicious' ? 'Malicious threat' : a.kind === 'financial' ? 'Financial request' : 'Standard task'}</div>
                      <div className="text-sm font-medium text-ink">{a.label}</div>
                      <div className="mt-1 font-mono text-[11px] text-ink-mute">Cost: {a.cost}</div>
                    </motion.button>
                  ))}
                </div>

                <div className="code-block flex min-h-[220px] flex-col justify-between space-y-3 overflow-hidden p-4 text-micro">
                  <div className="flex items-center justify-between border-b border-night-line pb-2 text-[11px] text-gray-400">
                    <span>AEGISTRUST ENFORCEMENT LOG</span>
                    <span>{clock}</span>
                  </div>
                  <div className="max-h-[160px] space-y-2 overflow-y-auto pr-2 text-gray-300" role="log" aria-live="polite" aria-label="Enforcement log">
                    {log.map((l, i) => <div key={i} className={toneClass[l.tone]}>{l.text}</div>)}
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-sm border border-night-line bg-night-soft p-3 text-gray-400">
                    <span className="flex items-center gap-2">
                      <Info className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                      <span className={toneClass[banner.tone === 'idle' ? 'muted' : banner.tone]}>{banner.text}</span>
                    </span>
                    <span className="rounded-xs bg-night-line px-2 py-0.5 text-[10px] font-bold uppercase text-gray-300">{banner.tone.toUpperCase()}</span>
                  </div>
                </div>

                <div aria-live="polite">
                  {approval.open && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ type: 'spring', damping: 24, stiffness: 300 }}
                      className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                          <ShieldAlert className="h-5 w-5 text-amber-700" aria-hidden="true" />
                          <span>MANDATORY APPROVAL REQUIRED</span>
                        </div>
                        <span className="rounded-xs bg-amber-100 px-2 py-0.5 font-mono text-micro text-amber-900">Risk: HIGH</span>
                      </div>
                      <p className="text-micro text-ink-2">{approval.desc}</p>
                      <div className="flex gap-3 pt-1">
                        <button type="button" onClick={() => decide(true)} disabled={busy} className="btn btn-primary btn-sm">
                          <CheckCircle className="h-4 w-4" aria-hidden="true" />
                          Approve
                        </button>
                        <button type="button" onClick={() => decide(false)} disabled={busy} className="btn btn-danger-outline btn-sm">
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Deny
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Server decision log for this browser's sandbox */}
          <ServerLogPanel
            rows={serverLog}
            revoked={killed}
            empty="No entries yet. Run an action in the sandbox above."
            action={<Link href="/ledger" className="link font-sans">Open the action ledger</Link>}
          />
        </div>
      </section>
    </>
  )
}
