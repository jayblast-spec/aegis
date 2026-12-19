const DEFAULT_BASE = 'https://aegistrust.digital'
const STORE_KEYS = ['assistantKey', 'ownerKey', 'baseUrl']

function cleanBase(value) {
  try {
    const url = new URL(String(value || '').trim() || DEFAULT_BASE)
    if (url.origin === DEFAULT_BASE) return url.origin
  } catch {
    /* stored or typed addresses outside the public site are ignored */
  }
  return DEFAULT_BASE
}

async function readSettings() {
  const stored = await chrome.storage.local.get(STORE_KEYS)
  return {
    assistantKey: typeof stored.assistantKey === 'string' ? stored.assistantKey : '',
    ownerKey: typeof stored.ownerKey === 'string' ? stored.ownerKey : '',
    baseUrl: cleanBase(stored.baseUrl || DEFAULT_BASE),
  }
}

async function api(path, key, init = {}) {
  const settings = await readSettings()
  const headers = { ...(init.headers || {}) }
  if (key) headers.authorization = `Bearer ${key}`
  if (init.body && !headers['content-type']) headers['content-type'] = 'application/json'
  const res = await fetch(`${settings.baseUrl}${path}`, { ...init, headers })
  let body = null
  try {
    body = await res.json()
  } catch {
    body = null
  }
  return { status: res.status, body, baseUrl: settings.baseUrl }
}

function gateBody(message) {
  const site = String(message.site || 'chat').slice(0, 40)
  const summary = String(message.summary || '').replace(/\s+/g, ' ').trim().slice(0, 1500)
  return {
    action: `Chat prompt on ${site}`.slice(0, 200),
    cost: 0,
    scopes: ['chat'],
    params: {
      site,
      summary: summary || '(empty prompt)',
      length: summary.length,
    },
  }
}

async function checkPrompt(message) {
  const settings = await readSettings()
  if (!settings.assistantKey.startsWith('aeg_agt_')) {
    return { decision: 'SKIP', reason: 'AegisTrust Guard is not connected.', baseUrl: settings.baseUrl }
  }
  const request = gateBody(message)
  try {
    const result = await api('/api/v1/gate', settings.assistantKey, {
      method: 'POST',
      body: JSON.stringify(request),
    })
    if (!result.body || !result.body.decision) {
      return {
        decision: 'DENY',
        reason: (result.body && result.body.error) || 'AegisTrust could not check this prompt. It was stopped.',
        receiptId: '',
        baseUrl: settings.baseUrl,
        request,
      }
    }
    return { ...result.body, baseUrl: settings.baseUrl, request }
  } catch {
    return {
      decision: 'DENY',
      reason: 'AegisTrust could not be reached. The prompt was stopped.',
      receiptId: '',
      baseUrl: settings.baseUrl,
      request,
    }
  }
}

async function releaseApproved(pendingActionId, request) {
  const settings = await readSettings()
  const polled = await api(`/api/actions/${encodeURIComponent(pendingActionId)}`, settings.assistantKey)
  const token = polled.body && polled.body.approvalToken
  if (!token) {
    return {
      decision: 'ESCALATE',
      reason: 'This prompt still needs an OK in My rules before it can be sent.',
      pendingActionId,
      baseUrl: settings.baseUrl,
    }
  }
  const released = await api('/api/v1/gate', settings.assistantKey, {
    method: 'POST',
    body: JSON.stringify({ ...request, approvalToken: token }),
  })
  if (released.body && released.body.decision === 'ALLOW') {
    return { ...released.body, baseUrl: settings.baseUrl }
  }
  return {
    decision: 'DENY',
    reason: (released.body && (released.body.reason || released.body.error)) || 'The approved prompt could not be released.',
    receiptId: released.body && released.body.receiptId,
    baseUrl: settings.baseUrl,
  }
}

async function decideHeld(message) {
  const settings = await readSettings()
  const pendingActionId = String(message.pendingActionId || '')
  const approve = Boolean(message.approve)
  if (!pendingActionId) return { decision: 'DENY', reason: 'Missing receipt for this prompt.' }

  if (settings.ownerKey.startsWith('aeg_own_') || settings.ownerKey.startsWith('aeg_apr_')) {
    const vote = await api('/api/approvals', settings.ownerKey, {
      method: 'POST',
      body: JSON.stringify({ actionId: pendingActionId, approve }),
    })
    if (vote.status >= 400) {
      return {
        decision: 'DENY',
        reason: (vote.body && vote.body.error) || 'Could not record your decision.',
        baseUrl: settings.baseUrl,
      }
    }
    if (!approve) {
      return { decision: 'DENY', reason: 'You blocked this prompt.', baseUrl: settings.baseUrl }
    }
    if (vote.body && vote.body.action && vote.body.action.status === 'pending') {
      return {
        decision: 'ESCALATE',
        reason: 'Your OK is saved. Another person still needs to approve this in My rules.',
        pendingActionId,
        baseUrl: settings.baseUrl,
      }
    }
    return releaseApproved(pendingActionId, message.request || gateBody(message))
  }

  if (!approve) return { decision: 'DENY', reason: 'You blocked this prompt.', baseUrl: settings.baseUrl }
  return {
    decision: 'ALLOW',
    reason: 'You allowed this prompt once.',
    local: true,
    baseUrl: settings.baseUrl,
  }
}

async function hardStopStatus() {
  const settings = await readSettings()
  if (!settings.ownerKey.startsWith('aeg_own_')) {
    return { supported: false, baseUrl: settings.baseUrl, connected: settings.assistantKey.startsWith('aeg_agt_') }
  }
  const result = await api('/api/hard-stop', settings.ownerKey)
  if (result.status >= 400) {
    return {
      supported: true,
      error: (result.body && result.body.error) || 'Could not read Hard Stop.',
      baseUrl: settings.baseUrl,
      connected: settings.assistantKey.startsWith('aeg_agt_'),
    }
  }
  return {
    supported: true,
    active: Boolean(result.body && result.body.active),
    baseUrl: settings.baseUrl,
    connected: settings.assistantKey.startsWith('aeg_agt_'),
  }
}

async function setHardStop(active) {
  const settings = await readSettings()
  if (!settings.ownerKey.startsWith('aeg_own_')) {
    return { ok: false, error: 'Add your sign-in key in the popup, or open Console.', baseUrl: settings.baseUrl }
  }
  const result = await api('/api/hard-stop', settings.ownerKey, {
    method: 'POST',
    body: JSON.stringify({ active: Boolean(active) }),
  })
  if (result.status >= 400) {
    return { ok: false, error: (result.body && result.body.error) || 'Could not update Hard Stop.', baseUrl: settings.baseUrl }
  }
  return { ok: true, active: Boolean(result.body && result.body.active), baseUrl: settings.baseUrl }
}

async function saveSettings(message) {
  const assistantKey = String(message.assistantKey || '').trim()
  const ownerKey = String(message.ownerKey || '').trim()
  const requested = String(message.baseUrl || '').trim() || DEFAULT_BASE
  let requestedOrigin = ''
  try {
    requestedOrigin = new URL(requested).origin
  } catch {
    requestedOrigin = ''
  }
  if (requestedOrigin !== DEFAULT_BASE) {
    throw new Error('AegisTrust Guard only connects to https://aegistrust.digital')
  }
  const baseUrl = DEFAULT_BASE
  if (assistantKey && !assistantKey.startsWith('aeg_agt_')) {
    throw new Error('The assistant key starts with aeg_agt_.')
  }
  if (ownerKey && !ownerKey.startsWith('aeg_own_') && !ownerKey.startsWith('aeg_apr_')) {
    throw new Error('The sign-in key starts with aeg_own_.')
  }
  await chrome.storage.local.set({ assistantKey, ownerKey, baseUrl })
  return { ok: true, baseUrl }
}

async function testConnection() {
  const settings = await readSettings()
  if (!settings.assistantKey.startsWith('aeg_agt_')) {
    return { ok: false, error: 'Paste your assistant key first.', baseUrl: settings.baseUrl }
  }
  const result = await api('/api/v1/gate', settings.assistantKey, {
    method: 'POST',
    body: JSON.stringify({ action: 'connection_test', cost: 0, scopes: ['chat'] }),
  })
  if (!result.body || !result.body.decision) {
    return { ok: false, error: (result.body && result.body.error) || 'The gate did not answer.', baseUrl: settings.baseUrl }
  }
  const stop = await hardStopStatus()
  return { ok: true, ...result.body, hardStop: stop, baseUrl: settings.baseUrl }
}

async function handle(message) {
  switch (message && message.type) {
    case 'checkPrompt':
      return checkPrompt(message)
    case 'decideHeld':
      return decideHeld(message)
    case 'getStatus':
      return hardStopStatus()
    case 'saveSettings':
      return saveSettings(message)
    case 'testConnection':
      return testConnection()
    case 'setHardStop':
      return setHardStop(message.active)
    case 'disconnect':
      await chrome.storage.local.remove(STORE_KEYS)
      return { ok: true }
    case 'readSettings': {
      const settings = await readSettings()
      return {
        connected: settings.assistantKey.startsWith('aeg_agt_'),
        hasOwnerKey: settings.ownerKey.startsWith('aeg_own_') || settings.ownerKey.startsWith('aeg_apr_'),
        baseUrl: settings.baseUrl,
        assistantKey: settings.assistantKey,
        ownerKey: settings.ownerKey,
      }
    }
    default:
      return { ok: false, error: 'Unknown request' }
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handle(message)
    .then(sendResponse)
    .catch(err => sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Request failed' }))
  return true
})
