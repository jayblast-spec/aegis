/** Schema a person can paste into a ChatGPT Custom GPT Action. Not served as a public URL. */
export const GATE_SCHEMA = {
  openapi: '3.1.0',
  info: {
    title: 'AegisTrust gate',
    version: '1.0.0',
    description: 'Ask AegisTrust before an action. ALLOW means go ahead, ESCALATE means wait for the human, DENY means stop. This only covers assistants that call this endpoint.',
  },
  servers: [{ url: 'https://aegistrust.digital' }],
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
          '200': { description: 'ALLOW' },
          '202': { description: 'ESCALATE: waiting for the human' },
          '403': { description: 'DENY' },
          '401': { description: 'Missing or invalid assistant key' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', description: 'The assistant key. Not the owner sign-in key.' },
    },
    schemas: {
      GateRequest: {
        type: 'object',
        required: ['action'],
        properties: {
          action: { type: 'string', description: 'What the assistant wants to do.' },
          cost: { type: 'number', description: 'Money amount in dollars, if any.' },
          scopes: { type: 'array', items: { type: 'string' } },
          params: { type: 'object' },
        },
      },
      GateResponse: {
        type: 'object',
        required: ['decision', 'reason', 'receiptId'],
        properties: {
          decision: { type: 'string', enum: ['ALLOW', 'DENY', 'ESCALATE'] },
          reason: { type: 'string' },
          receiptId: { type: 'string' },
        },
      },
    },
  },
} as const

export function gateSchemaText(): string {
  return JSON.stringify(GATE_SCHEMA, null, 2)
}
