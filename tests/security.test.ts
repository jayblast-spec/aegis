import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { trustedAppOrigin } from '@/lib/oauthProviders'
import { jsonLd } from '@/lib/jsonLd'
import { clientIp, clientIpHash, redact } from '@/lib/server/http'
import { resetRateLimits, takeToken } from '@/lib/server/rateLimit'

describe('security hardening', () => {
  it('trusts only the platform IP and keeps missing clients in one signup bucket', () => {
    const spoofed = new Request('http://localhost/api/owners', {
      headers: { 'x-forwarded-for': '1.2.3.4', 'x-real-ip': '203.0.113.9' },
    })
    expect(clientIp(spoofed)).toBe('203.0.113.9')
    const forwardedOnly = new Request('http://localhost/api/owners', { headers: { 'x-forwarded-for': '1.2.3.4' } })
    expect(clientIp(forwardedOnly)).toBeNull()
    expect(clientIpHash(forwardedOnly)).toBe(clientIpHash(new Request('http://localhost/api/owners')))
  })

  it('redacts keys, bearer tokens, and database URLs from logs', () => {
    const line = redact('failed Bearer aeg_own_' + 'a'.repeat(40) + ' postgres://user:secret@db.example/aegis')
    expect(line).not.toContain('aaaa')
    expect(line).not.toContain('secret@')
    expect(line).toContain('[redacted]')
  })

  it('rate-limits a burst and then allows a new window', () => {
    resetRateLimits()
    expect(takeToken('gate:test', 2, 1_000, 1_000)).toBe(true)
    expect(takeToken('gate:test', 2, 1_000, 1_100)).toBe(true)
    expect(takeToken('gate:test', 2, 1_000, 1_200)).toBe(false)
    expect(takeToken('gate:test', 2, 1_000, 2_100)).toBe(true)
  })

  it('accepts only the public site as an OAuth return origin', () => {
    expect(trustedAppOrigin('https://aegistrust.digital')).toBe('https://aegistrust.digital')
    expect(trustedAppOrigin('https://aegistrust.digital/oauth/callback')).toBe('https://aegistrust.digital')
    expect(trustedAppOrigin('https://evil.example')).toBeNull()
    expect(trustedAppOrigin('http://aegistrust.digital')).toBeNull()
    expect(trustedAppOrigin('https://user:pw@aegistrust.digital')).toBeNull()
  })

  it('escapes script-closing characters in JSON-LD', () => {
    expect(jsonLd({ name: '</script><script>alert(1)' })).not.toContain('</')
  })

  it('sets production security headers and does not publish source maps or wildcard CORS', () => {
    const config = readFileSync(join(process.cwd(), 'next.config.mjs'), 'utf8')
    expect(config).toContain('productionBrowserSourceMaps: false')
    expect(config).toContain('Strict-Transport-Security')
    expect(config).toContain('X-Content-Type-Options')
    expect(config).toContain('X-Frame-Options')
    expect(config).toContain('Referrer-Policy')
    expect(config).toContain('Permissions-Policy')
    expect(config).toContain('Content-Security-Policy')
    expect(config).not.toContain('Access-Control-Allow-Origin')
    const routes = readFileSync(join(process.cwd(), 'app/api/v1/gate/route.ts'), 'utf8')
    expect(routes).toContain('limitApi')
    expect(routes).not.toContain('Access-Control-Allow-Origin')
    expect(routes).not.toContain("'*'")
  })
})