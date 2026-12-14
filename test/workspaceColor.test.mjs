import assert from 'node:assert/strict'
import { test } from 'node:test'
import { workspaceColor, workspaceInk, workspaceLine, workspaceOrderWithPending, workspaceSlots } from '../src/client/workspaceColor.ts'

test('closing a group frees only its own color and the next opening gets the first gap', () => {
  const start = workspaceSlots(new Map(), ['A', 'B', 'C', 'D', 'E'])
  assert.deepEqual([...start.values()], [0, 1, 2, 3, 4])
  const remaining = workspaceSlots(start, ['B', 'B', 'C', 'E', ''])
  assert.deepEqual([...remaining], [['B', 1], ['C', 2], ['E', 4]])
  assert.equal(workspaceSlots(remaining, ['E', 'C', 'B']), remaining)
  const added = workspaceSlots(remaining, ['new', 'B', 'C', 'E'])
  assert.equal(added.get('new'), 0)
  const reopened = workspaceSlots(added, ['A', 'new', 'B', 'C', 'E'])
  assert.equal(reopened.get('A'), 3)
  for (const [id, slot] of added) assert.equal(reopened.get(id), slot)
  assert.equal(start.get('A'), 0)
  assert.equal(workspaceSlots(reopened, ['']).size, 0)
})

test('a full palette shares colors without displacing neighbors or freeing a still-used color', () => {
  const ids = Array.from({ length: 20 }, (_, i) => 'group-' + i)
  const full = workspaceSlots(new Map(), ids)
  const extra = workspaceSlots(full, [...ids, 'extra'])
  assert.equal(extra.get('extra'), 0)
  const partial = workspaceSlots(extra, [...ids.slice(1), 'extra', 'new'])
  assert.equal(partial.get('extra'), 0)
  assert.equal(partial.get('new'), 1)
  const inserted = workspaceSlots(full, [ids[0], 'inserted', ...ids.slice(1)])
  assert.equal(inserted.get('inserted'), 2)
  for (const [id, slot] of full) assert.equal(inserted.get(id), slot)
  const gap = workspaceSlots(extra, [...ids.filter((_, i) => i !== 4), 'extra', 'next'])
  assert.equal(gap.get('next'), 4)
})

test('a pending first tab takes its final place before ungrouped tabs', () => {
  const open = ['left', 'right', 'awaiting-registry', '']
  const registry = ['unused', 'left', 'middle', 'right']
  assert.deepEqual(workspaceOrderWithPending(open, ['middle'], registry),
    ['left', 'middle', 'right', 'awaiting-registry', ''])
  assert.deepEqual(workspaceOrderWithPending(open, ['right'], registry), open)
  assert.deepEqual(workspaceOrderWithPending([], ['first'], ['unused', 'first']), ['first'])
  assert.deepEqual(workspaceOrderWithPending(['left'], [''], registry), ['left', ''])
})

test('the strip starts with green, violet, orange, cyan, rose and blue in both themes', () => {
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => workspaceColor(i)), [
    'light-dark(#76d48c, #03672d)', 'light-dark(#d9a1fb, #70388e)', 'light-dark(#feb06f, #7f4502)',
    'light-dark(#4cd9e6, #036169)', 'light-dark(#fe99af, #922749)', 'light-dark(#92bdfe, #1852a3)',
  ])
})

test('fills, inks and rails repeat together after every twenty visible groups', () => {
  for (let slot = 0; slot < 20; slot++) {
    for (const color of [workspaceColor, workspaceInk, workspaceLine]) {
      assert.equal(color(slot + 20), color(slot))
      assert.equal(color(slot + 40), color(slot))
    }
  }
})

const pairOf = value => /^light-dark\((#[\da-f]{6}), (#[\da-f]{6})\)$/i.exec(value)?.slice(1)
const rgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
function luminance(color) {
  const [r, g, b] = color.map(c => c / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [dim, bright] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (bright + 0.05) / (dim + 0.05)
}

test('twenty distinct themed fills have readable labels on hover and clear rails', () => {
  for (const theme of [0, 1]) {
    const colors = new Set()
    const frame = rgb(theme ? '#292a2d' : '#f9fafb')
    for (let slot = 0; slot < 20; slot++) {
      const [fill, ink, line] = [workspaceColor, workspaceInk, workspaceLine].map(fn => pairOf(fn(slot))[theme])
      colors.add(fill)
      const hover = rgb(fill).map((value, i) => Math.round(value * 0.9 + rgb(ink)[i] * 0.1))
      assert.ok(contrast(rgb(ink), rgb(fill)) >= 4.5, 'label on ' + fill)
      assert.ok(contrast(rgb(ink), hover) >= 4.5, 'hover on ' + fill)
      assert.ok(contrast(rgb(line), frame) >= 3, 'rail ' + line)
      assert.equal(luminance(rgb(fill)) > luminance(rgb(ink)), theme === 0)
    }
    assert.equal(colors.size, 20)
  }
})
