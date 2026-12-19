import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { OAUTH_PROVIDERS } from '@/lib/oauthProviders'
import { handle, json, readJson } from '@/lib/server/http'
import { limitApi } from '@/lib/server/rateLimit'
import { HttpError } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  return handle(async () => {
    limitApi(req, 'oauth-revoke', 20, 60_000)
    const auth = req.headers.get('authorization')
    if (!auth?.startsWith('Bearer ')) throw new HttpError(401, 'unauthorized', 'Missing session')
    const accessToken = auth.slice('Bearer '.length).trim()
    if (!accessToken || accessToken.length > 4096) throw new HttpError(401, 'unauthorized', 'Missing session')

    const body = await readJson(req)
    const connectionId = body.connectionId
    if (typeof connectionId !== 'string' || !connectionId.trim() || connectionId.length > 80) {
      return json({ error: 'Missing connectionId', code: 'invalid_request' }, 400)
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!supabaseUrl || !supabaseAnon) return json({ error: 'This connection is not configured', code: 'not_configured' }, 500)

    const supabase = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    })

    const { data: userData, error: userError } = await supabase.auth.getUser(accessToken)
    if (userError || !userData.user) throw new HttpError(401, 'unauthorized', 'Invalid session')

    const { data: connection, error: fetchError } = await supabase
      .from('oauth_connections')
      .select('id, provider, status, access_token, refresh_token, delegation_id')
      .eq('id', connectionId)
      .single()
    if (fetchError || !connection) return json({ error: 'Connection not found', code: 'not_found' }, 404)
    if (connection.status === 'revoked') return NextResponse.json({ alreadyRevoked: true }, { headers: { 'Cache-Control': 'no-store' } })

    const provider = OAUTH_PROVIDERS[connection.provider]
    if (!provider) return json({ error: 'Unknown provider', code: 'invalid_request' }, 400)

    const tokenToRevoke = connection.refresh_token || connection.access_token
    let providerRevokeOk = false
    if (typeof tokenToRevoke === 'string' && tokenToRevoke) {
      const revokeRes = await fetch(provider.revokeUrl(tokenToRevoke), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      providerRevokeOk = revokeRes.ok
    }

    const nowIso = new Date().toISOString()
    await supabase.from('oauth_connections').update({ status: 'revoked', revoked_at: nowIso }).eq('id', connectionId)

    if (connection.delegation_id) {
      await supabase.from('delegations').update({ status: 'revoked', revoked_at: nowIso }).eq('id', connection.delegation_id)
      await supabase.from('delegation_events').insert({
        delegation_id: connection.delegation_id,
        user_id: userData.user.id,
        event_type: 'revoked',
        detail: providerRevokeOk
          ? `Revoked via ${provider.label} OAuth revoke endpoint`
          : `Marked revoked locally; ${provider.label} revoke call did not return OK`,
      })
    }

    return NextResponse.json({ revoked: true, providerRevokeOk }, { headers: { 'Cache-Control': 'no-store' } })
  })
}
