const statusEl = document.getElementById('status')
const messageEl = document.getElementById('message')
const assistantEl = document.getElementById('assistant-key')
const ownerEl = document.getElementById('owner-key')
const baseEl = document.getElementById('base-url')
const hardStopBtn = document.getElementById('hard-stop')
const consoleLink = document.getElementById('console-link')
const ledgerLink = document.getElementById('ledger-link')

let hardStopActive = false

function send(message) {
  return new Promise(resolve => {
    chrome.runtime.sendMessage(message, response => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message })
        return
      }
      resolve(response || { ok: false, error: 'No response' })
    })
  })
}

function setMessage(text) {
  messageEl.textContent = text || ''
}

function applyLinks(baseUrl) {
  const base = baseUrl || 'https://aegistrust.digital'
  consoleLink.href = `${base}/console`
  ledgerLink.href = `${base}/ledger`
}

async function ensureHostPermission(baseUrl) {
  const origin = new URL(baseUrl).origin + '/*'
  if (origin.startsWith('https://aegistrust.digital/')) return true
  const granted = await chrome.permissions.contains({ origins: [origin] })
  if (granted) return true
  return chrome.permissions.request({ origins: [origin] })
}

async function refresh() {
  const settings = await send({ type: 'readSettings' })
  assistantEl.value = settings.assistantKey || ''
  ownerEl.value = settings.ownerKey || ''
  baseEl.value = settings.baseUrl || 'https://aegistrust.digital'
  applyLinks(settings.baseUrl)
  const status = await send({ type: 'getStatus' })
  if (!settings.connected) {
    statusEl.textContent = 'Not connected'
    hardStopBtn.textContent = 'Open Console for Hard Stop'
    hardStopActive = false
    return
  }
  if (status.supported && status.active) {
    statusEl.textContent = 'Hard Stop active'
    hardStopBtn.textContent = 'Resume Normal Rules'
    hardStopActive = true
    return
  }
  statusEl.textContent = 'Protected'
  hardStopBtn.textContent = status.supported ? 'Activate Hard Stop' : 'Open Console for Hard Stop'
  hardStopActive = false
}

document.getElementById('connect').addEventListener('click', async () => {
  setMessage('')
  try {
    const baseUrl = (baseEl.value || 'https://aegistrust.digital').trim()
    const allowed = await ensureHostPermission(baseUrl)
    if (!allowed) {
      setMessage('Chrome needs permission to reach that server address.')
      return
    }
    const saved = await send({
      type: 'saveSettings',
      assistantKey: assistantEl.value,
      ownerKey: ownerEl.value,
      baseUrl,
    })
    if (saved.error) {
      setMessage(saved.error)
      return
    }
    setMessage('Connected. Prompts on ChatGPT, Claude, Gemini, and Grok will be checked.')
    await refresh()
  } catch (err) {
    setMessage(err instanceof Error ? err.message : 'Could not connect.')
  }
})

document.getElementById('test').addEventListener('click', async () => {
  setMessage('Testing')
  const result = await send({ type: 'testConnection' })
  if (!result.ok) {
    setMessage(result.error || 'The test did not finish.')
    return
  }
  setMessage(`${result.decision}: ${result.reason}`)
  await refresh()
})

hardStopBtn.addEventListener('click', async () => {
  const settings = await send({ type: 'readSettings' })
  const status = await send({ type: 'getStatus' })
  if (!status.supported) {
    chrome.tabs.create({ url: `${settings.baseUrl || 'https://aegistrust.digital'}/console` })
    return
  }
  const result = await send({ type: 'setHardStop', active: !hardStopActive })
  if (!result.ok) {
    setMessage(result.error || 'Could not update Hard Stop.')
    return
  }
  setMessage(result.active ? 'Hard Stop is on. Connected prompts are blocked.' : 'Normal rules are back on.')
  await refresh()
})

document.getElementById('disconnect').addEventListener('click', async () => {
  await send({ type: 'disconnect' })
  assistantEl.value = ''
  ownerEl.value = ''
  setMessage('Disconnected.')
  await refresh()
})

refresh()
