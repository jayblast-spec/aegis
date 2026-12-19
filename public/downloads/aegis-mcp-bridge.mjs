#!/usr/bin/env node
// Zero-dependency MCP stdio bridge. It exposes one tool, aegis_check_action,
// which asks POST {AEGIS_BASE_URL}/api/v1/gate before the assistant acts.
// AEGIS_API_KEY must be the assistant key (aeg_agt_...), not the owner sign-in key.

import { stdin, stdout } from 'node:process'

const base = (process.env.AEGIS_BASE_URL || 'https://aegistrust.digital').replace(/\/$/, '')
const apiKey = process.env.AEGIS_API_KEY || ''

const tool = {
  name: 'aegis_check_action',
  description: 'Ask AegisTrust whether this action is ALLOW, ESCALATE, or DENY. Call it before sending, paying, or sharing data. A DENY or ESCALATE means do not proceed.',
  inputSchema: {
    type: 'object',
    required: ['action'],
    properties: {
      action: { type: 'string', description: 'What the assistant wants to do.' },
      cost: { type: 'number', description: 'Money amount in dollars, if any.' },
      scopes: { type: 'array', items: { type: 'string' }, description: 'Action types, such as read or payments.' },
      params: { type: 'object', description: 'Details of the request.' },
    },
  },
}

function send(message) {
  const json = JSON.stringify(message)
  stdout.write(`Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}`)
}

function reply(id, result) {
  send({ jsonrpc: '2.0', id, result })
}

function fail(id, message) {
  send({ jsonrpc: '2.0', id, error: { code: -32000, message } })
}

async function checkAction(args) {
  if (!apiKey) throw new Error('AEGIS_API_KEY is not set')
  const res = await fetch(`${base}/api/v1/gate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(args ?? {}),
  })
  const body = await res.json().catch(() => ({ error: 'AegisTrust returned a non-JSON response' }))
  return { status: res.status, body }
}

async function onMessage(message) {
  if (!message || message.jsonrpc !== '2.0') return
  if (message.method === 'notifications/initialized' || message.id === undefined) return
  if (message.method === 'initialize') {
    reply(message.id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'aegis-mcp-bridge', version: '1.0.0' },
    })
    return
  }
  if (message.method === 'tools/list') {
    reply(message.id, { tools: [tool] })
    return
  }
  if (message.method === 'tools/call') {
    if (message.params?.name !== tool.name) {
      fail(message.id, 'Unknown tool')
      return
    }
    try {
      const result = await checkAction(message.params?.arguments ?? {})
      reply(message.id, {
        content: [{ type: 'text', text: JSON.stringify(result.body) }],
        isError: result.body?.decision !== 'ALLOW',
      })
    } catch (err) {
      fail(message.id, err instanceof Error ? err.message : 'Gate call failed')
    }
    return
  }
  fail(message.id, `Unsupported method ${message.method}`)
}

let buffer = Buffer.alloc(0)
stdin.on('data', chunk => {
  buffer = Buffer.concat([buffer, chunk])
  while (true) {
    const headerEnd = buffer.indexOf('\r\n\r\n')
    if (headerEnd === -1) return
    const header = buffer.subarray(0, headerEnd).toString('utf8')
    const match = /Content-Length:\s*(\d+)/i.exec(header)
    if (!match) {
      buffer = buffer.subarray(headerEnd + 4)
      continue
    }
    const length = Number(match[1])
    const start = headerEnd + 4
    if (buffer.length < start + length) return
    const raw = buffer.subarray(start, start + length).toString('utf8')
    buffer = buffer.subarray(start + length)
    try {
      void onMessage(JSON.parse(raw))
    } catch {
      // Ignore a frame that is not JSON. The client can retry.
    }
  }
})
