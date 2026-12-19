import { DbNotConfiguredError } from './db'
import { sha256Hex } from './crypto'
import { ValidationError } from './policy'
import { HttpError } from './service'

const MAX_BODY_BYTES = 16_384

const NO_STORE = { 'Cache-Control': 'no-store' }

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE })
}

export function bearer(req: Request): string | null {
  const h = req.headers.get('authorization')
  if (!h || !h.toLowerCase().startsWith('bearer ')) return null
  const token = h.slice(7).trim()
  return token || null
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text()
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'payload_too_large', 'Request body too large')
  if (!text.trim()) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new HttpError(400, 'invalid_json', 'Body must be valid JSON')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new HttpError(400, 'invalid_json', 'Body must be a JSON object')
  return parsed as Record<string, unknown>
}

/**
 * Only the platform-set x-real-ip is trusted. A caller-supplied
 * X-Forwarded-For first hop is ignored so signup limits cannot be rotated.
 * Missing IPs share one bucket instead of skipping the limit.
 */
export function clientIp(req: Request): string | null {
  const raw = req.headers.get('x-real-ip')?.trim() ?? ''
  if (!raw || raw.length > 80 || /[\s,]/.test(raw)) return null
  return raw
}

export function clientIpHash(req: Request): string {
  const ip = clientIp(req) ?? 'unknown'
  return sha256Hex((process.env.AEGIS_IP_SALT ?? 'aegis') + ':' + ip)
}

/** Strip secrets before anything is written to server logs. */
export function redact(value: unknown): string {
  const text = value instanceof Error ? value.message : String(value)
  return text
    .replace(/aeg_(own|agt|apr|apv)_[A-Za-z0-9_-]+/g, 'aeg_[redacted]')
    .replace(/postgres(?:ql)?:\/\/\S+/gi, 'postgres://[redacted]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .slice(0, 300)
}

/** Maps domain errors to JSON responses; never leaks internals. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn()
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message, code: err.code }, err.status)
    if (err instanceof ValidationError) return json({ error: err.message, code: 'invalid_request' }, 400)
    if (err instanceof DbNotConfiguredError) return json({ error: 'Enforcement store not configured', code: 'not_configured' }, 503)
    console.error('[aegis] unhandled error', redact(err))
    return json({ error: 'Internal server error', code: 'internal' }, 500)
  }
}
