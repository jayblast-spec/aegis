/** Saves a sign-in key as a text file on this device. The file is not uploaded anywhere. */
export function downloadSignInKey(secret: string, filename = 'aegistrust-sign-in-key.txt') {
  const text = [
    'AegisTrust sign-in key',
    '',
    'Keep this file private. Anyone who has this key can change your rules.',
    'AegisTrust stores only a scrambled copy and cannot show this key again.',
    '',
    secret,
    '',
  ].join('\n')
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
