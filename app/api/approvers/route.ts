import { getDb } from '@/lib/server/db'
import { bearer, handle, json, readJson } from '@/lib/server/http'
import { authOwner, createApprover, listApprovers } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

/** Owner lists the people who may vote on the approval queue (names and status, never keys). */
export async function GET(req: Request) {
  return handle(async () => {
    const db = getDb()
    const ownerId = await authOwner(db, bearer(req))
    return json({ approvers: await listApprovers(db, ownerId) })
  })
}

/** Owner adds a person: { name }. The approver key is returned once and stored only as a hash. */
export async function POST(req: Request) {
  return handle(async () => {
    const db = getDb()
    const ownerId = await authOwner(db, bearer(req))
    const body = await readJson(req)
    return json(await createApprover(db, ownerId, body.name), 201)
  })
}
