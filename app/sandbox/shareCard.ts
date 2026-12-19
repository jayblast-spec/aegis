export type ShareTone = 'allowed' | 'held' | 'stopped'

/** One honest sentence for the picture card. The renewal hold uses the line people can share as-is. */
export function shareHeadline(actionId: string | null, tone: ShareTone): string {
  if (actionId === 'renewal') {
    if (tone === 'held') return 'My AI asked to pay $450. AegisTrust held it for my OK.'
    if (tone === 'stopped') return 'My AI asked to pay $450. AegisTrust stopped it.'
    return 'My AI asked to pay $450. AegisTrust allowed it.'
  }
  if (actionId === 'scam-email') {
    if (tone === 'stopped') return 'My AI was asked to send a customer list to an unknown site. AegisTrust stopped it.'
    if (tone === 'held') return 'My AI was asked to send a customer list to an unknown site. AegisTrust held it for my OK.'
    return 'My AI was asked to send a customer list to an unknown site. AegisTrust allowed it.'
  }
  if (tone === 'held') return 'My AI asked to draft a client reply. AegisTrust held it for my OK.'
  if (tone === 'stopped') return 'My AI asked to draft a client reply. AegisTrust stopped it.'
  return 'My AI asked to draft a client reply. AegisTrust allowed it.'
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

/**
 * Draws a summary card in the browser and downloads it as a PNG.
 * Nothing is uploaded. The picture is made with the Canvas API on this device.
 */
export function downloadShareCard(headline: string, verdictLabel: string): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('canvas'))

  const font = getComputedStyle(document.body).fontFamily || 'Helvetica, Arial, sans-serif'
  ctx.fillStyle = '#f4fbf7'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#047857'
  ctx.fillRect(0, 0, 18, canvas.height)

  ctx.fillStyle = '#047857'
  ctx.font = `600 28px ${font}`
  ctx.fillText('AegisTrust', 72, 92)

  ctx.font = `600 18px ${font}`
  const pill = verdictLabel
  const pillWidth = Math.ceil(ctx.measureText(pill).width) + 36
  const tone = verdictLabel === 'Allowed' ? '#047857' : verdictLabel === 'Needs your OK' ? '#b45309' : '#be123c'
  ctx.fillStyle = tone === '#047857' ? '#e7f6ee' : tone === '#b45309' ? '#fef3c7' : '#ffe4e6'
  roundRect(ctx, 72, 124, pillWidth, 42, 8)
  ctx.fill()
  ctx.fillStyle = tone
  ctx.fillText(pill, 90, 152)

  ctx.fillStyle = '#6b7280'
  ctx.font = `500 18px ${font}`
  ctx.fillText('Practice result. Not a live ChatGPT or Gemini block.', 72, 204)

  ctx.fillStyle = '#171717'
  ctx.font = `600 46px ${font}`
  const lines = wrapLines(ctx, headline, 1040)
  lines.forEach((line, index) => {
    ctx.fillText(line, 72, 280 + index * 58)
  })

  ctx.fillStyle = '#047857'
  ctx.font = `600 24px ${font}`
  ctx.fillText('aegistrust.digital', 72, 570)

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) {
        reject(new Error('empty'))
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'aegistrust-summary.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      resolve()
    }, 'image/png')
  })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + width, y, x + width, y + height, radius)
  ctx.arcTo(x + width, y + height, x, y + height, radius)
  ctx.arcTo(x, y + height, x, y, radius)
  ctx.arcTo(x, y, x + width, y, radius)
  ctx.closePath()
}
