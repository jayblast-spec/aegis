// AegisTrust Connect: connect an app or agent with one button.
//
// authorizeConnect: the signed-in person approved the connection on
//   /connect; store their choices and return a one-time code (5 minutes).
// exchangeConnect: the app trades that code plus its PKCE verifier for its
//   own keys. Keys are created at that moment; only their hashes are stored.

import { createHash, randomBytes } from 'node:crypto'
import type { Db } from './db'
import { sha256Hex } from './crypto'
import { maxApproversRequired, parsePolicy, ValidationError } from './policy'
import { HttpError, createAgent, createApprover, setPolicy, writeLog } from './service'

const CODE_TTL_SECONDS = 300
const CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/
const VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/

/** Where the person is sent back. https only (http just for localhost testing); no fragments or credentials. */
export function checkRedirectUri(value: unknown): string {
  if (typeof value !== 'string' || value.length < 8 || value.length > 500) throw new ValidationError('redirectUri is invalid')
  let u: URL
  try {
    u = new URL(value)
  } catch {
    throw new ValidationError('redirectUri is invalid')
  }
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1'
  if (!(u.protocol === 'https:' || (u.protocol === 'http:' && local))) throw new ValidationError('redirectUri must use https')
  if (u.hash || u.username || u.password) throw new ValidationError('redirectUri is invalid')
  return u.toString()
}

function cleanName(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 80) throw new ValidationError(`${field} must be 1-80 characters`)
  return value.trim()
}

export async function authorizeConnect(db: Db, ownerId: string, body: Record<string, unknown>) {
  const appName = cleanName(body.appName, 'appName')
  const redirectUri = checkRedirectUri(body.redirectUri)
  if (body.codeChallengeMethod !== 'S256') throw new ValidationError('codeChallengeMethod must be S256')
  if (typeof body.codeChallenge !== 'string' || !CHALLENGE_RE.test(body.codeChallenge)) throw new ValidationError('codeChallenge is invalid')
  const approvals = body.approvals === 'app' ? 'app' : body.approvals === 'owner' || body.approvals === undefined ? 'owner' : null
  if (!approvals) throw new ValidationError('approvals must be "owner" or "app"')

  const policy = parsePolicy(body.policy) // same rules and limits as any policy; throws on anything invalid
  const approverName = approvals === 'app' ? `${appName} operators` : null

  const code = randomBytes(32).toString('base64url')
  return db.tx(ownerId, async q => {
    const needed = maxApproversRequired(policy)
    if (needed > 1) {
      const people = await q.query<{ n: number | string }>("select count(*)::int as n from aegis.approvers where owner_id = $1 and status = 'active'", [ownerId])
      const available = 1 + Number(people.rows[0].n) + (approverName ? 1 : 0)
      if (needed > available) throw new ValidationError(`A rule asks for ${needed} approvers but only ${available} would be set up`)
    }
    const { rows } = await q.query<{ expires_at: Date | string }>(
      `insert into aegis.connect_grants (owner_id, app_name, redirect_uri, code_hash, code_challenge, policy, approver_name, expires_at)
       values ($1, $2, $3, $4, $5, $6::jsonb, $7, now() + make_interval(secs => $8)) returning expires_at`,
      [ownerId, appName, redirectUri, sha256Hex(code), body.codeChallenge, JSON.stringify(body.policy), approverName, CODE_TTL_SECONDS],
    )
    return { code, expiresAt: new Date(rows[0].expires_at).toISOString() }
  })
}

const invalidGrant = () => new HttpError(400, 'invalid_grant', 'The connection code is invalid, expired or already used')

export async function exchangeConnect(db: Db, body: Record<string, unknown>) {
  const code = typeof body.code === 'string' && body.code.length >= 32 && body.code.length <= 128 ? body.code : null
  const verifier = typeof body.codeVerifier === 'string' && VERIFIER_RE.test(body.codeVerifier) ? body.codeVerifier : null
  if (!code || !verifier) throw invalidGrant()
  const redirectUri = checkRedirectUri(body.redirectUri)

  // Single use: claiming marks the grant used before anything is checked.
  const claimed = await db.tx(null, async q => {
    const { rows } = await q.query<{
      grant_id: string
      owner_id: string
      app_name: string
      redirect_uri: string
      code_challenge: string
      policy: unknown
      approver_name: string | null
      expires_at: Date | string
    }>('select * from aegis.claim_connect_grant($1)', [sha256Hex(code)])
    return rows[0] ?? null
  })
  if (!claimed) throw invalidGrant()
  const challenge = createHash('sha256').update(verifier, 'ascii').digest('base64url')
  if (new Date(claimed.expires_at).getTime() <= Date.now() || claimed.redirect_uri !== redirectUri || challenge !== claimed.code_challenge) {
    throw invalidGrant()
  }

  const ownerId = claimed.owner_id
  // Approver first, so a rule that needs that extra person can be saved.
  const approver = claimed.approver_name ? await createApprover(db, ownerId, claimed.approver_name) : null
  const created = await createAgent(db, ownerId, claimed.app_name)
  await setPolicy(db, ownerId, created.agent.id, claimed.policy)
  await db.tx(ownerId, async q => {
    await q.query('update aegis.connect_grants set agent_id = $1 where id = $2', [created.agent.id, claimed.grant_id])
    await writeLog(q, {
      ownerId,
      agentId: created.agent.id,
      eventType: 'app_connected',
      reason: `"${claimed.app_name}" connected with AegisTrust Connect (${new URL(claimed.redirect_uri).host}); approvals by ${
        approver ? `"${claimed.approver_name}" in the app, or the owner` : 'the owner in AegisTrust'
      }`,
      actorType: 'owner',
      actorId: ownerId,
    })
  })
  return {
    appName: claimed.app_name,
    agentId: created.agent.id,
    agentKey: created.agentKey,
    approverKey: approver ? approver.approverKey : null,
  }
}
