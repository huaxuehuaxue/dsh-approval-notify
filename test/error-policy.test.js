import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateErrorThrottle, shouldSuppressFinishAfterError } from '../lib/error-policy.js'

test('recurring errors do not reset the per-session quiet timer while throttled', () => {
  const sessionQuietMs = 5 * 60 * 1000
  const globalWindowMs = 10 * 60 * 1000
  const globalMax = 3
  let lastNotifiedAt = 0
  let recentNoticeTimes = []

  // t = 0 min: first error is announced and sets lastNotifiedAt.
  const first = evaluateErrorThrottle({
    now: 0,
    lastNotifiedAt,
    recentNoticeTimes,
    sessionQuietMs,
    globalWindowMs,
    globalMax,
  })
  assert.equal(first.allowed, true)
  assert.equal(first.reason, null)
  lastNotifiedAt = 1000 // simulated non-zero timestamp base
  recentNoticeTimes = [1000]

  // t = 1..4 min: recurring errors every minute are throttled without shifting lastNotifiedAt.
  for (let minute = 1; minute <= 4; minute += 1) {
    const step = evaluateErrorThrottle({
      now: 1000 + minute * 60 * 1000,
      lastNotifiedAt,
      recentNoticeTimes,
      sessionQuietMs,
      globalWindowMs,
      globalMax,
    })
    assert.equal(step.allowed, false)
    assert.equal(step.reason, 'session')
    recentNoticeTimes = step.nextNoticeTimes
  }

  // t = 5 min: quiet period elapsed, so the error is announced again.
  const recovered = evaluateErrorThrottle({
    now: 1000 + 5 * 60 * 1000,
    lastNotifiedAt,
    recentNoticeTimes,
    sessionQuietMs,
    globalWindowMs,
    globalMax,
  })
  assert.equal(recovered.allowed, true)
  assert.equal(recovered.reason, null)
  assert.equal(recovered.nextNoticeTimes.length, 2)
})

test('global error cap blocks once full and recovers after the window expires', () => {
  const sessionQuietMs = 5 * 60 * 1000
  const globalWindowMs = 10 * 60 * 1000
  const globalMax = 3
  const recent = [10_000, 20_000, 30_000]

  const blocked = evaluateErrorThrottle({
    now: 60_000,
    lastNotifiedAt: 0,
    recentNoticeTimes: recent,
    sessionQuietMs,
    globalWindowMs,
    globalMax,
  })
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.reason, 'global')
  assert.deepEqual(blocked.nextNoticeTimes, recent)

  // Once the oldest timestamps fall outside globalWindowMs, new errors are allowed.
  const recovered = evaluateErrorThrottle({
    now: 10_000 + globalWindowMs + 1,
    lastNotifiedAt: 0,
    recentNoticeTimes: recent,
    sessionQuietMs,
    globalWindowMs,
    globalMax,
  })
  assert.equal(recovered.allowed, true)
  assert.deepEqual(recovered.nextNoticeTimes, [20_000, 30_000, 10_000 + globalWindowMs + 1])
})

test('shouldSuppressFinishAfterError suppresses within 10s and allows afterwards', () => {
  assert.equal(shouldSuppressFinishAfterError({ now: 5000, lastErrorSeenAt: 0 }), false)
  assert.equal(shouldSuppressFinishAfterError({ now: 14_999, lastErrorSeenAt: 5000 }), true)
  assert.equal(shouldSuppressFinishAfterError({ now: 15_000, lastErrorSeenAt: 5000 }), false)
})
