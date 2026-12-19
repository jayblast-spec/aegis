import { getDb } from '@/lib/server/db'
import { bearer, handle, json, readJson } from '@/lib/server/http'
import { limitApi } from '@/lib/server/rateLimit'
import { authAgent, enforce, type EnforceBody } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

export type GateDecision = 'ALLOW' | 'DENY' | 'ESCALATE'

export interface GateBody {
  decision: GateDecision
  reason: string
  receiptId: string
  payloadHash: string
  allowed: boolean
  pendingActionId?: string
  expiresAt?: string
}

function toGate(body: EnforceBody): { status: number; body: GateBody } {
  const decision: GateDecision = body.decision.decision === 'ALLOWED' ? 'ALLOW' : body.decision.decision === 'REQUIRES_APPROVAL' ? 'ESCALATE' : 'DENY'
  const out: GateBody = {
    decision,
    reason: body.reason,
    receiptId: body.logId,
    payloadHash: body.payloadHash,
    allowed: decision === 'ALLOW',
  }
  if (body.pendingActionId) out.pendingActionId = body.pendingActionId
  if (body.expiresAt) out.expiresAt = body.expiresAt
  return { status: decision === 'ALLOW' ? 200 : decision === 'ESCALATE' ? 202 : 403, body: out }
}

/**
 * The connection endpoint for Custom GPTs, MCP bridges, and automations.
 * Same rules as POST /api/enforce. Decisions are ALLOW, ESCALATE, or DENY.
 * Each answer includes the append-only receipt id.
 */
export async function POST(req: Request) {
  return handle(async () => {
    limitApi(req, 'gate', 90, 60_000)
    const db = getDb()
    const auth = await authAgent(db, bearer(req))
    const body = await readJson(req)
    const result = await enforce(db, auth, body)
    const gate = toGate(result.body)
    return json(gate.body, gate.status)
  })
}
