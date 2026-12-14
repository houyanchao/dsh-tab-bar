import assert from 'node:assert/strict'
import { test } from 'node:test'
import manifest from '../package.json' with { type: 'json' }
import { en, zh } from '../src/client/locales.ts'

test('share text uses localized punctuation and the installable package name', () => {
  assert.equal(en['about.shareText'], `DeepSeek Harness Plugin: ${manifest.name}`)
  assert.equal(zh['about.shareText'], `DeepSeek Harness 插件：${manifest.name}`)
})
