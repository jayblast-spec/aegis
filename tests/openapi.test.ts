import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GATE_SCHEMA, gateSchemaText } from '@/app/lib/gateSchema'

describe('gate schema and mcp bridge', () => {
  it('keeps the schema off a public URL and points it at the canonical gate', () => {
    expect(existsSync(join(process.cwd(), 'app/openapi.json/route.ts'))).toBe(false)
    expect(existsSync(join(process.cwd(), 'public/openapi.json'))).toBe(false)
    expect(GATE_SCHEMA.servers.map(server => server.url)).toEqual(['https://aegistrust.digital'])
    expect(GATE_SCHEMA.paths['/api/v1/gate'].post.operationId).toBe('checkAction')
    expect(gateSchemaText()).not.toContain('vercel.app')
    expect(gateSchemaText()).not.toContain('—')
    const connect = readFileSync(join(process.cwd(), 'app/connect/ConnectKit.tsx'), 'utf8')
    expect(connect).toContain('Copy Schema')
    expect(connect).not.toContain('/openapi.json')
    expect(connect).not.toContain('vercel.app')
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
