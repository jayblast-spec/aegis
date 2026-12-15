/**
 * Apps that connect to AegisTrust with one button. Pressing Connect sends the
 * signed-in person to the app's start address; the app then asks AegisTrust
 * for exactly what it wants to do, and the person approves on /connect.
 */
export type ConnectApp = { name: string; site: string; description: string; startUrl: string }

export const CONNECT_APPS: ConnectApp[] = [
  {
    name: 'FloodOS',
    site: 'floodos.digital',
    description: 'Flood and water risk console: proposes pumps and barriers for a person to approve.',
    startUrl: 'https://floodos.digital/api/aegistrust/start',
  },
]

/** Another app's connect link, pasted by the person. https only. */
export function safeStartUrl(value: string): string | null {
  try {
    const u = new URL(value.trim())
    return u.protocol === 'https:' && !u.username && !u.password ? u.toString() : null
  } catch {
    return null
  }
}
