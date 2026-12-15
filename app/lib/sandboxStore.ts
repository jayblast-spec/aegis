// The sandbox runs against the live enforcement API as a throwaway owner
// account created for this browser. Its keys live in this browser only.
// Shared by /sandbox (which creates and uses it) and /ledger (which reads its log).
export type SandboxState = { ownerKey: string; agents: Record<string, { id: string; key: string }> }
export const SANDBOX_STORAGE = 'aegis.sandbox.v1'

export function loadSandbox(): SandboxState | null {
  try {
    const raw = window.localStorage.getItem(SANDBOX_STORAGE)
    return raw ? (JSON.parse(raw) as SandboxState) : null
  } catch {
    return null
  }
}

export function saveSandbox(s: SandboxState | null) {
  try {
    if (s) window.localStorage.setItem(SANDBOX_STORAGE, JSON.stringify(s))
    else window.localStorage.removeItem(SANDBOX_STORAGE)
  } catch {
    /* storage unavailable: sandbox lasts for this tab only */
  }
}
