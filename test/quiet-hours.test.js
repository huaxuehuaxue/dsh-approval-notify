import test from 'node:test'
import assert from 'node:assert/strict'
import { isInQuietHours, parseTimeMinutes } from '../lib/quiet-hours.js'

test('parseTimeMinutes parses valid HH:MM and rejects invalid inputs', () => {
  assert.equal(parseTimeMinutes('00:00'), 0)
  assert.equal(parseTimeMinutes('8:30'), 510)
  assert.equal(parseTimeMinutes('23:59'), 1439)
  assert.equal(parseTimeMinutes('24:00'), null)
  assert.equal(parseTimeMinutes('12:60'), null)
  assert.equal(parseTimeMinutes('not-a-time'), null)
  assert.equal(parseTimeMinutes(''), null)
})

test('isInQuietHours handles same-day windows', () => {
  const at = (h, m) => new Date(2026, 11, 14, h, m, 0)
  assert.equal(isInQuietHours({ enabled: true, start: '12:00', end: '14:00', now: at(11, 59) }), false)
  assert.equal(isInQuietHours({ enabled: true, start: '12:00', end: '14:00', now: at(12, 0) }), true)
  assert.equal(isInQuietHours({ enabled: true, start: '12:00', end: '14:00', now: at(13, 30) }), true)
  assert.equal(isInQuietHours({ enabled: true, start: '12:00', end: '14:00', now: at(14, 0) }), false)
})

test('isInQuietHours handles overnight windows and disabled state', () => {
  const at = (h, m) => new Date(2026, 11, 14, h, m, 0)
  assert.equal(isInQuietHours({ enabled: true, start: '23:00', end: '08:00', now: at(22, 59) }), false)
  assert.equal(isInQuietHours({ enabled: true, start: '23:00', end: '08:00', now: at(23, 0) }), true)
  assert.equal(isInQuietHours({ enabled: true, start: '23:00', end: '08:00', now: at(2, 15) }), true)
  assert.equal(isInQuietHours({ enabled: true, start: '23:00', end: '08:00', now: at(8, 0) }), false)
  assert.equal(isInQuietHours({ enabled: false, start: '23:00', end: '08:00', now: at(2, 15) }), false)
  assert.equal(isInQuietHours({ enabled: true, start: '08:00', end: '08:00', now: at(8, 0) }), false)
})
