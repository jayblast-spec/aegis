import { getDb } from '@/lib/server/db'
import { bearer, handle, json, readJson } from '@/lib/server/http'
import { authVoter, decideApproval, listApprovals } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

/** The approval queue (default: pending only). Owner key or approver key. */
export async function GET(req: Request) {
  return handle(async () => {
    const db = getDb()
    const who = await authVoter(db, bearer(req))
    const status = new URL(req.url).searchParams.get('status') ?? 'pending'
    return json({ actions: await listApprovals(db, who.ownerId, status) })
  })
}

/** A person votes: { actionId, approve: boolean }. Owner key or approver key; never an agent key. */
export async function POST(req: Request) {
  return handle(async () => {
    const db = getDb()
    const who = await authVoter(db, bearer(req))
    const body = await readJson(req)
    return json({ action: await decideApproval(db, who, body.actionId, body.approve) })
  })
}
