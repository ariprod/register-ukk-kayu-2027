import { timingSafeEqual } from 'node:crypto'

/**
 * When ADMIN_PIN is configured, the PIN is checked here before anything reaches
 * Apps Script. Without it, the PIN is forwarded and Apps Script remains the authority.
 */
export function isPinAccepted(pin: string): boolean {
  const expected = process.env.ADMIN_PIN
  if (!expected) return pin.length > 0
  const a = Buffer.from(pin)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function hasServerPin(): boolean {
  return Boolean(process.env.ADMIN_PIN)
}
