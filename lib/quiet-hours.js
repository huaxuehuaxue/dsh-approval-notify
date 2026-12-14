/**
 * Pure Quiet Hours (Do Not Disturb) time-window checks.
 */

/**
 * Parse `"HH:MM"` (24-hour) into minutes since midnight (`0..1439`).
 * @param {unknown} value - candidate time string.
 * @returns {number | null} minutes since midnight, or null when invalid.
 */
export function parseTimeMinutes(value) {
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (match === null) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

/**
 * Whether `now` falls inside the configured `[start, end)` quiet-hours window.
 * Supports both same-day windows (e.g. 12:00–14:00) and overnight windows
 * (e.g. 23:00–08:00).
 * @param {{ enabled: boolean, start: string, end: string, now?: Date }} input
 * @returns {boolean} true when notifications should be silenced.
 */
export function isInQuietHours({ enabled, start, end, now = new Date() }) {
  if (enabled !== true) return false
  const startMinutes = parseTimeMinutes(start)
  const endMinutes = parseTimeMinutes(end)
  if (startMinutes === null || endMinutes === null || startMinutes === endMinutes) return false
  const current = now.getHours() * 60 + now.getMinutes()
  if (startMinutes < endMinutes) {
    return current >= startMinutes && current < endMinutes
  }
  return current >= startMinutes || current < endMinutes
}
