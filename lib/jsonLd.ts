/** JSON for a script tag. Escapes "<" so a value cannot close the script. */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
