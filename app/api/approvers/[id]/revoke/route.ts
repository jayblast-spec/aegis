import { getDb } from '@/lib/server/db'
import { bearer, handle, json } from '@/lib/server/http'
import { authOwner, revokeApprover } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

/** Owner removes a person. Their key stops working and their unreleased approvals stop counting. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const db = getDb()
    const ownerId = await authOwner(db, bearer(req))
    const { id } = await ctx.params
    return json(await revokeApprover(db, ownerId, id))
  })
}
