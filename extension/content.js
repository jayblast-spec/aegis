(() => {
  const HOST_ID = 'aegis-trust-guard-root'
  let bypass = false
  let busy = false

  function siteName() {
    const host = location.hostname
    if (host.includes('chatgpt') || host.includes('openai')) return 'ChatGPT'
    if (host.includes('claude')) return 'Claude'
    if (host.includes('gemini')) return 'Gemini'
    if (host.includes('grok')) return 'Grok'
    return host
  }

  function visible(el) {
    if (!el) return false
    const rect = el.getBoundingClientRect()
    return rect.width > 40 && rect.height > 16
  }

  function findComposer() {
    const nodes = [...document.querySelectorAll('textarea, [contenteditable="true"]')]
    return nodes.reverse().find(visible) || null
  }

  function readPrompt(target) {
    const editor = (target && target.closest && target.closest('textarea, [contenteditable="true"]')) || findComposer()
    if (!editor) return ''
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) return editor.value.trim()
    return (editor.innerText || editor.textContent || '').trim()
  }

  function findSendButton() {
    const selectors = [
      'button[data-testid="send-button"]',
      'button[aria-label="Send prompt"]',
      'button[aria-label="Send message"]',
      'button[aria-label="Send Message"]',
      'button.send-button',
      'button[aria-label*="Send"]',
      'button[aria-label*="send"]',
      'button[type="submit"]',
    ]
    for (const selector of selectors) {
      const found = [...document.querySelectorAll(selector)].find(btn => visible(btn) && !btn.disabled)
      if (found) return found
    }
    return null
  }

  function isSendControl(target) {
    const btn = target && target.closest && target.closest('button, [role="button"]')
    if (!btn || btn.disabled) return null
    const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('data-testid') || ''} ${btn.textContent || ''}`.toLowerCase()
    if (btn.matches('button[data-testid="send-button"], button.send-button, button[type="submit"]')) return btn
    if (/\bsend\b|submit prompt|submit message/.test(label)) return btn
    return null
  }

  function host() {
    let root = document.getElementById(HOST_ID)
    if (!root) {
      root = document.createElement('div')
      root.id = HOST_ID
      document.documentElement.appendChild(root)
    }
    return root.shadowRoot || root.attachShadow({ mode: 'open' })
  }

  function clearUi() {
    const root = document.getElementById(HOST_ID)
    if (root && root.shadowRoot) root.shadowRoot.replaceChildren()
  }

  function text(tag, value, attrs) {
    const node = document.createElement(tag)
    node.textContent = value
    if (attrs) {
      for (const [key, attr] of Object.entries(attrs)) node.setAttribute(key, attr)
    }
    return node
  }

  function historyLink(receiptId) {
    const link = document.createElement('a')
    const id = typeof receiptId === 'string' ? receiptId.slice(0, 80) : ''
    link.href = id ? `https://aegistrust.digital/ledger?receipt=${encodeURIComponent(id)}` : 'https://aegistrust.digital/ledger'
    link.target = '_blank'
    link.rel = 'noreferrer'
    link.textContent = 'Open History'
    return link
  }

  function mount(css, node) {
    const shadow = host()
    const style = document.createElement('style')
    style.textContent = css
    shadow.replaceChildren(style, node)
    return shadow
  }

  function showDeny(result) {
    const card = document.createElement('div')
    card.className = 'card'
    const title = text('h2', 'AegisTrust Hard Stop', { id: 'aegis-stop-title' })
    const reason = text('p', result.reason || 'This prompt was stopped.')
    const receipt = text('p', `Receipt ${result.receiptId || 'not issued'}`)
    const history = document.createElement('p')
    history.append(historyLink(result.receiptId))
    const close = text('button', 'Close', { type: 'button' })
    close.addEventListener('click', clearUi)
    card.append(title, reason, receipt, history, close)
    const wrap = document.createElement('div')
    wrap.className = 'wrap'
    wrap.setAttribute('role', 'alertdialog')
    wrap.setAttribute('aria-labelledby', 'aegis-stop-title')
    wrap.append(card)
    mount(
      '.wrap{position:fixed;inset:16px 16px auto 16px;z-index:2147483646;font:15px/1.45 system-ui,sans-serif}.card{background:#fff1f2;color:#171717;border:1px solid #fda4af;border-radius:10px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.12)}h2{margin:0 0 8px;font-size:18px}p{margin:0 0 8px}a{color:#9f1239}button{margin-top:8px;min-height:44px;padding:0 14px;border:0;border-radius:6px;background:#171717;color:#fff;cursor:pointer}',
      wrap,
    )
  }

  function showEscalate(result, onAllow, onBlock) {
    const card = document.createElement('div')
    card.className = 'card'
    const lead = document.createElement('p')
    const strong = document.createElement('strong')
    strong.textContent = 'Ask me first. '
    lead.append(strong, document.createTextNode(result.reason || 'AegisTrust is holding this prompt.'))
    const receipt = text('p', `Receipt ${result.receiptId || 'not issued'}`)
    const row = document.createElement('div')
    row.className = 'row'
    const allow = text('button', 'Allow Once', { type: 'button', class: 'allow' })
    const block = text('button', 'Block', { type: 'button', class: 'block' })
    allow.addEventListener('click', onAllow)
    block.addEventListener('click', onBlock)
    row.append(allow, block)
    card.append(lead, receipt, row)
    const bar = document.createElement('div')
    bar.className = 'bar'
    bar.setAttribute('role', 'dialog')
    bar.setAttribute('aria-label', 'AegisTrust needs your OK')
    bar.append(card)
    mount(
      '.bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483646;font:15px/1.45 system-ui,sans-serif}.card{background:#fff;color:#171717;border:1px solid #dfdfdf;border-radius:10px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.14)}p{margin:0 0 10px}.row{display:flex;gap:8px;flex-wrap:wrap}button{min-height:44px;padding:0 14px;border-radius:6px;border:1px solid #dfdfdf;cursor:pointer;font:inherit}.allow{background:#3ecf8e;border-color:#3ecf8e}.block{background:#fff}',
      bar,
    )
  }

  function sendMessage(payload) {
    return new Promise(resolve => {
      try {
        chrome.runtime.sendMessage(payload, response => {
          if (chrome.runtime.lastError) {
            resolve({ decision: 'DENY', reason: 'AegisTrust Guard could not reach its background worker. The prompt was stopped.' })
            return
          }
          resolve(response || { decision: 'DENY', reason: 'AegisTrust Guard got no answer. The prompt was stopped.' })
        })
      } catch {
        resolve({ decision: 'DENY', reason: 'AegisTrust Guard could not check this prompt. It was stopped.' })
      }
    })
  }

  function replay(sendButton) {
    bypass = true
    const button = sendButton || findSendButton()
    if (button) button.click()
    window.setTimeout(() => {
      bypass = false
    }, 800)
  }

  async function guard(event, sendButton, promptTarget) {
    if (bypass) return
    if (busy) {
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      return
    }
    const summary = readPrompt(promptTarget)
    if (!summary) return
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
    busy = true
    clearUi()
    const result = await sendMessage({ type: 'checkPrompt', site: siteName(), summary })
    if (!result || result.decision === 'SKIP' || result.decision === 'ALLOW') {
      busy = false
      replay(sendButton)
      return
    }
    if (result.decision === 'ESCALATE') {
      showEscalate(
        result,
        async () => {
          const decided = await sendMessage({
            type: 'decideHeld',
            approve: true,
            pendingActionId: result.pendingActionId,
            request: result.request,
            site: siteName(),
            summary,
          })
          if (decided && decided.decision === 'ALLOW') {
            clearUi()
            busy = false
            replay(sendButton)
            return
          }
          if (decided && decided.decision === 'ESCALATE') {
            showEscalate(decided, () => {}, () => {
              clearUi()
              busy = false
            })
            return
          }
          busy = false
          showDeny(decided || { reason: 'This prompt was stopped.' })
        },
        async () => {
          await sendMessage({
            type: 'decideHeld',
            approve: false,
            pendingActionId: result.pendingActionId,
            request: result.request,
          })
          clearUi()
          busy = false
          showDeny({ reason: 'You blocked this prompt.', receiptId: result.receiptId, baseUrl: result.baseUrl })
        },
      )
      return
    }
    busy = false
    showDeny(result)
  }

  document.addEventListener(
    'keydown',
    event => {
      if (bypass || busy) return
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
      const editor = event.target && event.target.closest && event.target.closest('textarea, [contenteditable="true"]')
      if (!editor || !visible(editor)) return
      guard(event, findSendButton(), editor)
    },
    true,
  )

  document.addEventListener(
    'click',
    event => {
      if (bypass || busy) return
      if (event.target && event.target.closest && event.target.closest(`#${HOST_ID}`)) return
      const sendButton = isSendControl(event.target)
      if (!sendButton) return
      guard(event, sendButton, findComposer())
    },
    true,
  )

  document.addEventListener(
    'submit',
    event => {
      if (bypass || busy) return
      const form = event.target
      if (!(form instanceof HTMLFormElement)) return
      if (!form.querySelector('textarea, [contenteditable="true"]')) return
      guard(event, findSendButton(), form)
    },
    true,
  )
})()
