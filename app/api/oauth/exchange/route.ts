import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { OAUTH_PROVIDERS, oauthRedirectUri, trustedAppOrigin } from '@/lib/oauthProviders'
import { handle, json, readJson } from '@/lib/server/http'
import { limitApi } from '@/lib/server/rateLimit'
import { HttpError } from '@/lib/server/service'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  return handle(async () => {
    limitApi(req, 'oauth-exchange', 10, 60_000)
    const auth = req.headers.get('authorization')
    if (!auth?.startsWith('Bearer ')) throw new HttpError(401, 'unauthorized', 'Missing session')
    const accessToken = auth.slice('Bearer '.length).trim()
    if (!accessToken || accessToken.length > 4096) throw new HttpError(401, 'unauthorized', 'Missing session')

    const body = await readJson(req)
    const code = body.code
    const providerId = body.provider
    const origin = trustedAppOrigin(body.origin)
    if (typeof code !== 'string' || !code.trim() || code.length > 2048 || typeof providerId !== 'string' || !origin) {
      return json({ error: 'Missing code, origin, or provider', code: 'invalid_request' }, 400)
    }
    const provider = OAUTH_PROVIDERS[providerId]
    if (!provider) return json({ error: 'Unknown provider', code: 'invalid_request' }, 400)
    const clientSecret = process.env[provider.clientSecretEnvVar]
    if (!clientSecret) return json({ error: 'This connection is not configured', code: 'not_configured' }, 500)

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!supabaseUrl || !supabaseAnon) return json({ error: 'This connection is not configured', code: 'not_configured' }, 500)

    const supabase = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    })

    const { data: userData, error: userError } = await supabase.auth.getUser(accessToken)
    if (userError || !userData.user) throw new HttpError(401, 'unauthorized', 'Invalid session')
    const userId = userData.user.id

    const tokenRes = await fetch(provider.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: provider.clientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: oauthRedirectUri(origin),
      }),
    })
    const tokenJson = await tokenRes.json().catch(() => null)
    if (!tokenRes.ok || !tokenJson || typeof tokenJson.access_token !== 'string') {
      return json({ error: 'The provider rejected this connection', code: 'oauth_exchange_failed' }, 400)
    }

    const { access_token, refresh_token, scope, expires_in } = tokenJson as {
      access_token: string
      refresh_token?: string
      scope?: string
      expires_in?: number
    }

    let accountEmail: string | null = null
    if (provider.userinfoUrl) {
      const userinfoRes = await fetch(provider.userinfoUrl, { headers: { Authorization: `Bearer ${access_token}` } })
      if (userinfoRes.ok) {
        const userinfo = await userinfoRes.json().catch(() => null)
        if (userinfo && typeof userinfo.email === 'string' && userinfo.email.length <= 320) accountEmail = userinfo.email
      }
    }

    const { data: delegation, error: delegationError } = await supabase
      .from('delegations')
      .insert({
        user_id: userId,
        agent_name: `${provider.label} (real connection)`,
        scope_email: true,
        scope_bank: false,
        scope_pii: false,
        spending_cap_cents: 0,
        approval_trigger_cents: null,
      })
      .select('id, agent_name, status')
      .single()
    if (delegationError || !delegation) return json({ error: 'Failed to record delegation', code: 'oauth_store_failed' }, 500)

    const { data: connection, error: connectionError } = await supabase
      .from('oauth_connections')
      .insert({
        user_id: userId,
        delegation_id: delegation.id,
        provider: providerId,
        account_email: accountEmail,
        access_token,
        refresh_token: refresh_token ?? null,
        scope: scope ?? provider.scope,
        token_expires_at: expires_in ? new Date(Date.now() + expires_in * 1000).toISOString() : null,
      })
      .select('id, provider, account_email, delegation_id')
      .single()
    if (connectionError || !connection) return json({ error: 'Failed to store connection', code: 'oauth_store_failed' }, 500)

    return NextResponse.json({ connection, delegation }, { headers: { 'Cache-Control': 'no-store' } })
  })
}
