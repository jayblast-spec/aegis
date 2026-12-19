import { sha256Hex } from './crypto'
import { HttpError } from './service'
import { bearer, clientIp } from './http'

type Bucket = { reset: number; count: number }

const buckets = new Map<string, Bucket>()

/** True when this key is still inside its limit for the window. */
export function takeToken(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (buckets.size > 5000) {
    for (const [name, bucket] of buckets) {
      if (bucket.reset <= now) buckets.delete(name)
    }
  }
  const current = buckets.get(key)
  if (!current || current.reset <= now) {
    buckets.set(key, { reset: now + windowMs, count: 1 })
    return true
  }
  current.count += 1
  return current.count <= limit
}

/** Test hook. */
export function resetRateLimits() {
  buckets.clear()
}

/**
 * In-memory limit for one server instance. Vercel Hobby has no paid firewall,
 * so this stops a burst against the instance that received it. The database
 * still enforces the owner-signup cap across instances.
 */
export function limitApi(req: Request, bucket: string, limit: number, windowMs: number) {
  const ip = clientIp(req) ?? 'unknown'
  const token = bearer(req)
  const checks = [`${bucket}:ip:${sha256Hex(ip)}`]
  if (token) checks.push(`${bucket}:key:${sha256Hex(token)}`)
  for (const key of checks) {
    if (!takeToken(key, limit, windowMs)) {
      throw new HttpError(429, 'rate_limited', 'Too many requests. Wait a minute and try again.')
    }
  }
}
