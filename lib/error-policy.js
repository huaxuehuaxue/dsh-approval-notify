/**
 * Pure error-throttling and post-error finish-suppression decisions.
 *
 * Keeping these rules pure makes them testable without a Cordis context and
 * prevents regressions such as resetting the per-session quiet timer on
 * throttled errors or forgetting to suppress finish alerts when error notices
 * are turned off.
 */

/**
 * Whether a finish reminder right after an error should be suppressed.
 * @param {{ now: number, lastErrorSeenAt: number, windowMs?: number }} input
 * @returns {boolean} true when a recent error should suppress the finish banner.
 */
export function shouldSuppressFinishAfterError({ now, lastErrorSeenAt, windowMs = 10000 }) {
  return lastErrorSeenAt > 0 && now - lastErrorSeenAt < windowMs
}

/**
 * Decide whether an error reminder may be announced now and compute the pruned
 * global window timestamps.
 *
 * Never advances `lastNotifiedAt` when returning `allowed: false`, so recurring
 * errors within the quiet period do not perpetually extend their own silence.
 *
 * @param {{
 *   now: number,
 *   lastNotifiedAt: number,
 *   recentNoticeTimes: number[],
 *   sessionQuietMs: number,
 *   globalWindowMs: number,
 *   globalMax: number,
 * }} input
 * @returns {{ allowed: boolean, reason: 'session' | 'global' | null, nextNoticeTimes: number[] }}
 */
export function evaluateErrorThrottle({
  now,
  lastNotifiedAt,
  recentNoticeTimes,
  sessionQuietMs,
  globalWindowMs,
  globalMax,
}) {
  const pruned = (Array.isArray(recentNoticeTimes) ? recentNoticeTimes : [])
    .filter(at => Number.isFinite(at) && now - at < globalWindowMs)
  if (lastNotifiedAt > 0 && now - lastNotifiedAt < sessionQuietMs) {
    return { allowed: false, reason: 'session', nextNoticeTimes: pruned }
  }
  if (pruned.length >= globalMax) {
    return { allowed: false, reason: 'global', nextNoticeTimes: pruned }
  }
  return { allowed: true, reason: null, nextNoticeTimes: [...pruned, now] }
}
