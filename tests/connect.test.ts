// AegisTrust Connect: one-button connection, real routes, real Postgres (PGlite).

import { createHash, randomBytes } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setDb } from '@/lib/server/db'
import { createTestDb } from './helpers/testDb'
import * as owners from '@/app/api/owners/route'
import * as agents from '@/app/api/agents/route'
import * as approversRoute from '@/app/api/approvers/route'
import * as enforceRoute from '@/app/api/enforce/route'
import * as decisions from '@/app/api/decisions/route'
import * as authorize from '@/app/api/connect/authorize/route'
import * as token from '@/app/api/connect/token/route'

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

function req(method: string, path: string, key?: string | null, body?: unknown) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-real-ip': `10.9.0.${++ip % 250}` }
  if (key) headers.authorization = `Bearer ${key}`
  return new Request(`http://localhost${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
}
async function call(res: Promise<Response>) {
  const r = await res
  return { status: r.status, body: (await r.json()) as Json }
}
const newOwner = async () => (await call(owners.POST(req('POST', '/api/owners', null, { label: 'connect test' })))).body.ownerKey as string
const pkce = () => {
  const verifier = randomBytes(32).toString('base64url')
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') }
}

const REDIRECT = 'https://floodos.digital/api/aegistrust/callback'
const FLOOD_POLICY = {
  allowedScopes: ['pump', 'barrier'],
  scopeRules: {
    pump: { approval: 'always', allowedActions: ['start_pump', 'stop_pump'], allowedValues: { actuator: ['P-1', 'P-2'] } },
    barrier: { approval: 'always', allowedActions: ['raise_barrier', 'lower_barrier'] },
  },
}

const approve = (ownerKey: string | null, challenge: string, extra: Json = {}) =>
  call(authorize.POST(req('POST', '/api/connect/authorize', ownerKey, {
    appName: 'FloodOS', redirectUri: REDIRECT, codeChallenge: challenge, codeChallengeMethod: 'S256', policy: FLOOD_POLICY, approvals: 'app', ...extra,
  })))
const exchange = (code: string, verifier: string, redirectUri = REDIRECT) =>
  call(token.POST(req('POST', '/api/connect/token', null, { code, codeVerifier: verifier, redirectUri })))

describe('AegisTrust Connect', () => {
  it('connects an app end to end: the app gets its own keys, rules apply, the record shows it', async () => {
    const owner = await newOwner()
    const { verifier, challenge } = pkce()
    const a = await approve(owner, challenge)
    expect(a.status).toBe(201)
    const x = await exchange(a.body.code, verifier)
    expect(x.status).toBe(201)
    expect(x.body.appName).toBe('FloodOS')
    expect(x.body.agentKey).toMatch(/^aeg_agt_/)
    expect(x.body.approverKey).toMatch(/^aeg_apr_/)

    // The connected app is an ordinary agent under the owner, with the chosen rules.
    const list = await call(agents.GET(req('GET', '/api/agents', owner)))
    expect(list.body.agents).toHaveLength(1)
    expect([...list.body.agents[0].policy.allowedScopes].sort()).toEqual(['barrier', 'pump'])
    const people = await call(approversRoute.GET(req('GET', '/api/approvers', owner)))
    expect(people.body.approvers.map((p: Json) => p.name)).toEqual(['FloodOS operators'])

    const held = await call(enforceRoute.POST(req('POST', '/api/enforce', x.body.agentKey, { action: 'start_pump', scopes: ['pump'], params: { actuator: 'P-1' } })))
    expect(held.status).toBe(202)
    const blocked = await call(enforceRoute.POST(req('POST', '/api/enforce', x.body.agentKey, { action: 'start_pump', scopes: ['pump'], params: { actuator: 'P-9' } })))
    expect(blocked.status).toBe(403)

    const log = await call(decisions.GET(req('GET', '/api/decisions?limit=50', owner)))
    expect(log.body.decisions.some((d: Json) => d.eventType === 'app_connected' && /floodos\.digital/.test(d.reason))).toBe(true)
  })

  it('when the owner approves alone, no approver key is handed to the app', async () => {
    const owner = await newOwner()
    const { verifier, challenge } = pkce()
    const a = await approve(owner, challenge, { approvals: 'owner' })
    const x = await exchange(a.body.code, verifier)
    expect(x.status).toBe(201)
    expect(x.body.approverKey).toBeNull()
  })

  it('a code works once only', async () => {
    const owner = await newOwner()
    const { verifier, challenge } = pkce()
    const a = await approve(owner, challenge)
    expect((await exchange(a.body.code, verifier)).status).toBe(201)
    const again = await exchange(a.body.code, verifier)
    expect(again.status).toBe(400)
    expect(again.body.code).toBe('invalid_grant')
  })

  it('a stolen code is useless without the app’s secret verifier, and is burned by the attempt', async () => {
    const owner = await newOwner()
    const { verifier, challenge } = pkce()
    const a = await approve(owner, challenge)
    expect((await exchange(a.body.code, pkce().verifier)).status).toBe(400)
    expect((await exchange(a.body.code, verifier)).status).toBe(400)
  })

  it('the code must come back to the same address it was issued for', async () => {
    const owner = await newOwner()
    const { verifier, challenge } = pkce()
    const a = await approve(owner, challenge)
    expect((await exchange(a.body.code, verifier, 'https://evil.example/callback')).status).toBe(400)
  })

  it('an expired code is refused', async () => {
    const owner = await newOwner()
    const { verifier, challenge } = pkce()
    const a = await approve(owner, challenge)
    await t.admin("update aegis.connect_grants set expires_at = now() - interval '1 second'")
    expect((await exchange(a.body.code, verifier)).status).toBe(400)
  })

  it('only an owner can approve a connection; agents, approvers and strangers cannot', async () => {
    const owner = await newOwner()
    const { challenge } = pkce()
    expect((await approve(null, challenge)).status).toBe(401)
    expect((await approve('aeg_own_' + 'x'.repeat(43), challenge)).status).toBe(401)
    const person = await call(approversRoute.POST(req('POST', '/api/approvers', owner, { name: 'Ada' })))
    expect((await approve(person.body.approverKey, challenge)).status).toBe(401)
  })

  it('refuses unsafe return addresses, weak challenges and invalid rules', async () => {
    const owner = await newOwner()
    const { challenge } = pkce()
    expect((await approve(owner, challenge, { redirectUri: 'http://floodos.digital/cb' })).status).toBe(400)
    expect((await approve(owner, challenge, { redirectUri: 'javascript:alert(1)' })).status).toBe(400)
    expect((await approve(owner, challenge, { redirectUri: 'https://user:pw@floodos.digital/cb' })).status).toBe(400)
    expect((await approve(owner, 'short')).status).toBe(400)
    expect((await approve(owner, challenge, { codeChallengeMethod: 'plain' })).status).toBe(400)
    expect((await approve(owner, challenge, { policy: { allowedScopes: [] } })).status).toBe(400)
    // A real "__proto__" key, as an attacker would send it in raw JSON.
    expect((await approve(owner, challenge, { policy: JSON.parse('{"allowedScopes":["x"],"__proto__":{"y":1}}') })).status).toBe(400)
    expect((await approve(owner, challenge, { approvals: 'everyone' })).status).toBe(400)
    // localhost over http is allowed for testing an app on your own computer
    expect((await approve(owner, challenge, { redirectUri: 'http://localhost:3000/cb' })).status).toBe(201)
  })

  it('a rule needing more approvers than would exist is refused up front', async () => {
    const owner = await newOwner()
    const { challenge } = pkce()
    const policy = { allowedScopes: ['public_alert'], scopeRules: { public_alert: { approval: 'always', approvers: 3 } } }
    expect((await approve(owner, challenge, { policy, approvals: 'owner' })).status).toBe(400)
    // owner + the app's operators = 2 people, so a 2-approver rule is fine
    expect((await approve(owner, challenge, { policy: { ...policy, scopeRules: { public_alert: { approval: 'always', approvers: 2 } } } })).status).toBe(201)
  })

  it('grants are private to their owner (row-level security)', async () => {
    const rows = await t.asApp<{ n: number }>('select count(*)::int as n from aegis.connect_grants')
    expect(rows[0].n).toBe(0)
  })
})
