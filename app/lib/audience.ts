/** Which voice the site is using. Stored only in this browser. */
export type Audience = 'everyone' | 'developers'

/** Versioned so a future change can ignore an older saved value. */
export const AUDIENCE_STORAGE_KEY = 'aegis.audience.v1'

export const AUDIENCE_EVENT = 'aegis-audience'

export function readStoredAudience(): Audience {
  try {
    return localStorage.getItem(AUDIENCE_STORAGE_KEY) === 'developers' ? 'developers' : 'everyone'
  } catch {
    return 'everyone'
  }
}

export function writeAudience(mode: Audience) {
  try {
    localStorage.setItem(AUDIENCE_STORAGE_KEY, mode)
  } catch {
    /* private mode or blocked storage: the choice lasts for this page view */
  }
  document.documentElement.dataset.audience = mode
  window.dispatchEvent(new Event(AUDIENCE_EVENT))
}

/**
 * Runs before the page paints so the saved mode does not flash the other one.
 * Sets `data-audience` on <html>. CSS shows one voice and hides the other.
 */
export function audienceBootScript(): string {
  const key = JSON.stringify(AUDIENCE_STORAGE_KEY)
  return `try{var m=localStorage.getItem(${key});document.documentElement.dataset.audience=m==="developers"?"developers":"everyone"}catch(e){document.documentElement.dataset.audience="everyone"}`
}
