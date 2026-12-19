/** Shared everyday words for decisions the API returns as ALLOWED, REQUIRES_APPROVAL, or BLOCKED. */

export function plainDecision(decision: string | null | undefined): string {
  if (decision === 'ALLOWED') return 'Allowed'
  if (decision === 'REQUIRES_APPROVAL') return 'Needs your OK'
  if (decision === 'BLOCKED') return 'Stopped'
  return 'Noted'
}

export function plainEvent(eventType: string): string {
  const labels: Record<string, string> = {
    enforce: 'Asked to do something',
    release: 'Went ahead after a yes',
    approve: 'You said yes',
    deny: 'You said no',
    expire: 'The request expired',
    revoke: 'Assistant stopped',
    policy_set: 'Rules saved',
    agent_created: 'Assistant added',
    approver_added: 'Person added',
    approver_revoked: 'Person removed',
    cancel: 'Request cancelled',
    app_connected: 'App connected',
  }
  return labels[eventType] ?? 'Update'
}

export function plainActor(actorType: string): string {
  const labels: Record<string, string> = {
    owner: 'You',
    agent: 'The assistant',
    approver: 'A person you named',
    system: 'AegisTrust',
  }
  return labels[actorType] ?? 'Recorded actor'
}

/** A short reason for a refusal, based on the server text, without quoting the protocol. */
export function plainBlockedReason(reason: string): string {
  const text = reason.toLowerCase()
  if (text.includes('hard stop')) return 'Emergency Hard Stop is on, so every connected action is blocked until you resume.'
  if (text.includes('revok')) return 'This assistant is stopped, so the request was refused.'
  if (text.includes('per-action cap') || text.includes('exceeds per-action')) return 'This costs more than the limit for a single action.'
  if (text.includes('window')) return 'This would go over the spending limit for the time window.'
  if (/\brate\b/.test(text) || text.includes('already ran')) return 'This has already happened as many times as the rule allows.'
  if (text.includes('scope') || text.includes('not permitted')) return 'This kind of action is not on the allowed list, so it was refused.'
  if (text.includes('not allowed') || text.includes('may not use') || text.includes('requires')) return 'A detail in the request is outside the rules, so it was refused.'
  return 'This did not fit the rules, so it was refused.'
}

export function plainLogSummary(row: { decision: string | null; reason: string; eventType: string }): string {
  if (row.decision === 'ALLOWED') return 'This fit the rules, so it could go ahead.'
  if (row.decision === 'REQUIRES_APPROVAL') return 'This is waiting for a person to say yes or no.'
  if (row.decision === 'BLOCKED') return plainBlockedReason(row.reason)
  return plainEvent(row.eventType)
}
