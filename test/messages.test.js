import test from 'node:test'
import assert from 'node:assert/strict'
import { fmt, texts } from '../lib/messages.js'

test('fmt fills named placeholders and leaves unknown ones alone', () => {
  assert.equal(fmt('a {b} c', { b: 1 }), 'a 1 c')
  assert.equal(fmt('a {b} c', {}), 'a {b} c')
  assert.equal(fmt('{a}{a}', { a: 'x' }), 'xx')
  assert.equal(fmt('plain'), 'plain')
})

test('both languages expose the same message keys', () => {
  const zh = Object.keys(texts('zh')).sort()
  const en = Object.keys(texts('en')).sort()
  assert.deepEqual(en, zh)
})

test('every message is non-empty in both languages', () => {
  for (const language of ['zh', 'en']) {
    for (const [key, value] of Object.entries(texts(language))) {
      assert.equal(typeof value, 'string', `${language}.${key} must be a string`)
      assert.ok(value.length > 0, `${language}.${key} is empty`)
    }
  }
})

test('error skip templates interpolate minutes and max in both languages', () => {
  for (const language of ['zh', 'en']) {
    const t = texts(language)
    const sessionMsg = fmt(t.skipSessionError, { minutes: 7 })
    const capMsg = fmt(t.skipErrorCap, { minutes: 15, max: 4 })
    assert.ok(sessionMsg.includes('7'))
    assert.ok(!sessionMsg.includes('{minutes}'))
    assert.ok(capMsg.includes('15'))
    assert.ok(capMsg.includes('4'))
    assert.ok(!capMsg.includes('{minutes}'))
    assert.ok(!capMsg.includes('{max}'))
  }
})

test('sound status templates format cleanly in both languages', () => {
  for (const language of ['zh', 'en']) {
    const t = texts(language)
    const sys = fmt(t.soundSystem, { tone: 'Glass' })
    const afplay = fmt(t.soundAfplay, { tone: 'Glass' })
    assert.ok(sys.includes('Glass') && !sys.includes('{tone}'))
    assert.ok(afplay.includes('Glass') && !afplay.includes('{tone}'))
    assert.ok(t.soundOff.length > 0)
  }
})

test('non-Chinese languages fall back to English', () => {
  assert.equal(texts('fr').statusNever, texts('en').statusNever)
  assert.equal(texts('ja').statusNever, texts('en').statusNever)
})