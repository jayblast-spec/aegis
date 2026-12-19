import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setDb } from '@/lib/server/db'
import { createTestDb } from './helpers/testDb'
import * as owners from '@/app/api/owners/route'
import * as agents from '@/app/api/agents/route'
import * as policies from '@/app/api/policies/route'
import * as gate from '@/app/api/v1/gate/route'
import * as hardStop from '@/app/api/hard-stop/route'
import * as decisions from '@/app/api/decisions/route'
import { HARD_STOP_REASON } from '@/lib/server/hardStop'

type Json = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

let t: Awaited<ReturnType<typeof createTestDb>>
let ip = 0

beforeAll(async () => {
  t = await createTestDb()
  setDb(t.db)
})
afterAll(async () => {
  setDb(null)
  await t.close()
})

function request(method: string, path: string, key?: string | null, body?: unknown) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-real-ip': `10.9.0.${++ip % 250}` }
  if (key) headers.authorization = `Bearer ${key}`
  return new Request(`http://localhost${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
}

async function call(res: Promise<Response>): Promise<{ status: number; body: Json }> {
  const r = await res
  return { status: r.status, body: (await r.json()) as Json }
}

describe('emergency hard stop on the live gate', () => {
  it('allows, then denies with a receipt, then allows again after resume', async () => {
    const owner = await call(owners.POST(request('POST', '/api/owners', null, { label: 'hard stop owner' })))
    expect(owner.status).toBe(201)
    const created = await call(agents.POST(request('POST', '/api/agents', owner.body.ownerKey, { name: 'gate agent' })))
    expect(created.status).toBe(201)
    const policy = await call(policies.PUT(request('PUT', '/api/policies', owner.body.ownerKey, {
      agentId: created.body.agent.id,
      policy: { allowedScopes: ['read'], approvalThreshold: null },
    })))
    expect(policy.status).toBe(200)

    const ask = { action: 'connection_test', cost: 0, scopes: ['read'] }
    const allowed = await call(gate.POST(request('POST', '/api/v1/gate', created.body.agentKey, ask)))
    expect(allowed.status).toBe(200)
    expect(allowed.body.decision).toBe('ALLOW')
    expect(allowed.body.receiptId).toBeTruthy()

    const on = await call(hardStop.POST(request('POST', '/api/hard-stop', owner.body.ownerKey, { active: true })))
    expect(on.status).toBe(200)
    expect(on.body.active).toBe(true)

    const denied = await call(gate.POST(request('POST', '/api/v1/gate', created.body.agentKey, ask)))
    expect(denied.status).toBe(403)
    expect(denied.body.decision).toBe('DENY')
    expect(denied.body.reason).toBe(HARD_STOP_REASON)
    expect(denied.body.receiptId).toBeTruthy()
    expect(denied.body.payloadHash).toHaveLength(64)

    const log = await call(decisions.GET(request('GET', '/api/decisions?limit=20', owner.body.ownerKey)))
    const receipt = (log.body.decisions as Json[]).find(row => row.id === denied.body.receiptId)
    expect(receipt).toBeTruthy()
    expect(receipt?.reason).toBe(HARD_STOP_REASON)
    expect(receipt?.decision).toBe('BLOCKED')

    const still = await call(policies.GET(request('GET', `/api/policies?agentId=${created.body.agent.id}`, owner.body.ownerKey)))
    expect(still.body.policy.allowedScopes).toEqual(['read'])

    const off = await call(hardStop.POST(request('POST', '/api/hard-stop', owner.body.ownerKey, { active: false })))
    expect(off.body.active).toBe(false)
    const again = await call(gate.POST(request('POST', '/api/v1/gate', created.body.agentKey, ask)))
    expect(again.status).toBe(200)
    expect(again.body.decision).toBe('ALLOW')
  })

  it('does not let one owner stop another owner', async () => {
    const a = await call(owners.POST(request('POST', '/api/owners', null, { label: 'a' })))
    const b = await call(owners.POST(request('POST', '/api/owners', null, { label: 'b' })))
    const agent = await call(agents.POST(request('POST', '/api/agents', b.body.ownerKey, { name: 'b agent' })))
    await call(policies.PUT(request('PUT', '/api/policies', b.body.ownerKey, { agentId: agent.body.agent.id, policy: { allowedScopes: ['read'] } })))
    await call(hardStop.POST(request('POST', '/api/hard-stop', a.body.ownerKey, { active: true })))
    const result = await call(gate.POST(request('POST', '/api/v1/gate', agent.body.agentKey, { action: 'connection_test', scopes: ['read'] })))
    expect(result.body.decision).toBe('ALLOW')
  })
})
