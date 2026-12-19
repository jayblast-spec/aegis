import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** OpenAPI 3.1 description of the live gate, for a ChatGPT Custom GPT Action. */
export async function GET(req: Request) {
  const origin = new URL(req.url).origin
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'AegisTrust gate',
      version: '1.0.0',
      description: 'Ask AegisTrust before an action. ALLOW means go ahead, ESCALATE means wait for the human, DENY means stop. This only covers assistants that call this endpoint. It does not intercept ChatGPT, Claude, Gemini, or Grok unless that assistant is connected.',
    },
    servers: [{ url: origin }, { url: 'https://aegistrust.digital' }],
    paths: {
      '/api/v1/gate': {
        post: {
          operationId: 'checkAction',
          summary: 'Check one action against the owner rules',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GateRequest' },
              },
            },
          },
          responses: {
            '200': { description: 'ALLOW', content: { 'application/json': { schema: { $ref: '#/components/schemas/GateResponse' } } } },
            '202': { description: 'ESCALATE: waiting for the human', content: { 'application/json': { schema: { $ref: '#/components/schemas/GateResponse' } } } },
            '403': { description: 'DENY', content: { 'application/json': { schema: { $ref: '#/components/schemas/GateResponse' } } } },
            '401': { description: 'Missing or invalid assistant key' },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'aeg_agt_', description: 'The assistant key shown once in My rules. Not the owner sign-in key.' },
      },
      schemas: {
        GateRequest: {
          type: 'object',
          required: ['action'],
          additionalProperties: true,
          properties: {
            action: { type: 'string', minLength: 1, maxLength: 200, description: 'What the assistant wants to do.' },
            cost: { type: 'number', minimum: 0, description: 'Money amount in dollars, if any.' },
            scopes: { type: 'array', items: { type: 'string' }, maxItems: 64, description: 'Action types this request uses, such as read or payments.' },
            params: { type: 'object', additionalProperties: true },
            measures: { type: 'object', additionalProperties: { type: 'number' } },
            approvalToken: { type: 'string', description: 'Single-use token from an approved hold. Omit on the first ask.' },
          },
        },
        GateResponse: {
          type: 'object',
          required: ['decision', 'reason', 'receiptId', 'payloadHash', 'allowed'],
          properties: {
            decision: { type: 'string', enum: ['ALLOW', 'DENY', 'ESCALATE'] },
            reason: { type: 'string' },
            receiptId: { type: 'string', description: 'Append-only receipt id. Look it up in History.' },
            payloadHash: { type: 'string', description: 'SHA-256 of the exact request this receipt is bound to.' },
            allowed: { type: 'boolean' },
            pendingActionId: { type: 'string' },
            expiresAt: { type: 'string' },
          },
        },
      },
    },
  }
  return NextResponse.json(spec, { headers: { 'Cache-Control': 'no-store' } })
}
