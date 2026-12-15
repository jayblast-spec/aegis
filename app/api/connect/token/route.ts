import { getDb } from '@/lib/server/db'
import { handle, json, readJson } from '@/lib/server/http'
import { exchangeConnect } from '@/lib/server/connect'

export const dynamic = 'force-dynamic'

/**
 * The app trades its one-time code and PKCE verifier for its own keys.
 * Server-to-server; the code is single use and expires after 5 minutes.
 */
export async function POST(req: Request) {
  return handle(async () => json(await exchangeConnect(getDb(), await readJson(req)), 201))
}
