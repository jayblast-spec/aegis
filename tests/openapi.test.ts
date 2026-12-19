import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GET } from '@/app/openapi.json/route'

describe('openapi and mcp bridge', () => {
  it('describes the real gate request and response', async () => {
    const res = await GET(new Request('https://preview.example/openapi.json'))
    expect(res.status).toBe(200)
    const spec = await res.json()
    expect(spec.openapi).toBe('3.1.0')
    expect(spec.servers.map((s: { url: string }) => s.url)).toEqual(['https://preview.example', 'https://aegistrust.digital'])
    const post = spec.paths['/api/v1/gate'].post
    expect(post.security).toEqual([{ bearerAuth: [] }])
    expect(post.requestBody.content['application/json'].schema.$ref).toBe('#/components/schemas/GateRequest')
    expect(spec.components.schemas.GateRequest.required).toEqual(['action'])
    expect(spec.components.schemas.GateResponse.properties.decision.enum).toEqual(['ALLOW', 'DENY', 'ESCALATE'])
    expect(spec.components.schemas.GateResponse.required).toContain('receiptId')
    expect(JSON.stringify(spec)).not.toContain('—')
  })

  it('ships a bridge that reads AEGIS_BASE_URL and calls the gate', () => {
    const source = readFileSync(join(process.cwd(), 'public/downloads/aegis-mcp-bridge.mjs'), 'utf8')
    expect(source).toContain('AEGIS_BASE_URL')
    expect(source).toContain('https://aegistrust.digital')
    expect(source).toContain('aegis_check_action')
    expect(source).toContain('/api/v1/gate')
    expect(source).toContain('AEGIS_API_KEY')
    expect(source).not.toContain('—')
  })
})
