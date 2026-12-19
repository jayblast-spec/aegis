import { getDb } from '@/lib/server/db'
import { bearer, handle, json, readJson } from '@/lib/server/http'
import { authOwner, getHardStop, setHardStop } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

/** Whether this owner's Emergency Hard Stop is on. Owner key required. */
export async function GET(req: Request) {
  return handle(async () => {
    const db = getDb()
    const ownerId = await authOwner(db, bearer(req))
    return json(await getHardStop(db, ownerId))
  })
}

/** Turn the workspace Hard Stop on or off. Prior rules are not rewritten. */
export async function POST(req: Request) {
  return handle(async () => {
    const db = getDb()
    const ownerId = await authOwner(db, bearer(req))
    const body = await readJson(req)
    if (typeof body.active !== 'boolean') return json({ error: 'active must be true or false', code: 'invalid_request' }, 400)
    return json(await setHardStop(db, ownerId, body.active))
  })
}
