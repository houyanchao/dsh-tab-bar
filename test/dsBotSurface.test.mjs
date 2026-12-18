import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isDsBotSurface, observeDsBotSurface } from '../src/client/dsBotSurface.ts'

test('recognizes the DS Bot shell and ignores its Agent-mode return button', () => {
  const node = { isConnected: true }
  const doc = { querySelector: selector => selector === '.bt-leftcol' ? node : null }
  assert.equal(isDsBotSurface(doc), true)
  doc.querySelector = () => null
  assert.equal(isDsBotSurface(doc), false)
})

test('announces entering and leaving DS Bot mode and disconnects cleanly', () => {
  let shell = { isConnected: true }
  const doc = { querySelector: selector => selector === '.bt-leftcol' ? shell : null }
  const changes = []
  let callback
  let options
  let disconnected = false
  const previous = globalThis.MutationObserver
  globalThis.MutationObserver = class {
    constructor(notify) { callback = notify }
    observe(root, config) { options = { root, config } }
    disconnect() { disconnected = true }
  }
  try {
    const stop = observeDsBotSurface(doc, active => changes.push(active))
    assert.deepEqual(changes, [true])
    assert.deepEqual(options.config, { childList: true, subtree: true })
    shell.isConnected = false
    shell = null
    callback()
    callback()
    shell = { isConnected: true }
    callback()
    assert.deepEqual(changes, [true, false, true])
    stop()
    assert.equal(disconnected, true)
  } finally {
    globalThis.MutationObserver = previous
  }
})
