import { getDb } from '@/lib/server/db'
import { bearer, handle, json, readJson } from '@/lib/server/http'
import { authOwner } from '@/lib/server/service'
import { authorizeConnect } from '@/lib/server/connect'

export const dynamic = 'force-dynamic'

/** The signed-in owner approved a connection on /connect: returns a one-time code (owner key only). */
export async function POST(req: Request) {
  return handle(async () => {
    const db = getDb()
    const ownerId = await authOwner(db, bearer(req))
    return json(await authorizeConnect(db, ownerId, await readJson(req)), 201)
  })
}
