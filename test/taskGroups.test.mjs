import assert from 'node:assert/strict'
import { test } from 'node:test'
import { groupTasks, hiddenTaskGroup, tabState, taskDotStates, taskGroup, taskOrder } from '../src/client/taskGroups.ts'

test('session activity uses the matching host StateDot across tabs, workspaces and tasks', () => {
  for (const [state, dot] of Object.entries({
    approval: 'warning', question: 'warning', 'plan-review': 'warning',
    running: 'ongoing', subagent: 'ongoing', failed: 'error', done: 'done',
  })) {
    assert.equal(taskDotStates[taskGroup(state)], dot, state)
  }
})

test('a collapsed group reports its most urgent hidden tab, independent of tab order', () => {
  const tabs = [
    { id: 'unread', unread: 'done' },
    { id: 'parent', subagentRunning: true },
    { id: 'error', unread: 'failed' },
    { id: 'plan', pendingInteraction: 'plan-review', running: true },
  ]
  assert.equal(hiddenTaskGroup(tabs, 'plan'), 'failed')
  for (const group of taskOrder) {
    assert.equal(hiddenTaskGroup(tabs, null), group)
    assert.equal(hiddenTaskGroup([...tabs].reverse(), null), group)
    tabs.pop()
  }
  assert.equal(hiddenTaskGroup([{ id: 'idle' }, { id: 'current', running: true }], 'current'), undefined)
  assert.equal(hiddenTaskGroup([], null), undefined)
})

test('pending requests win over simultaneous activity and unread status across workspaces', () => {
  const tabs = ['question', 'approval', 'plan-review'].map((pendingInteraction, i) => ({
    id: String(i), workspaceId: i === 0 ? '' : 'collapsed', pendingInteraction, running: true, unread: 'failed',
  }))
  const groups = groupTasks(tabs)
  assert.deepEqual(groups.pending, tabs)
  assert.deepEqual(taskOrder.flatMap(group => groups[group]), tabs)
})

test('only active or unread sessions appear, with errors before running and unread results', () => {
  const tabs = [
    { id: 'idle' }, { id: 'manual', unread: 'done' },
    { id: 'parent', subagentRunning: true, unread: 'failed' },
    { id: 'failed', unread: 'failed' }, { id: 'live', running: true }, { id: 'legacy', unread: 'done' },
  ]
  const groups = groupTasks(tabs)
  assert.deepEqual(taskOrder.map(key => groups[key].map(tab => tab.id)),
    [[], ['failed'], ['parent', 'live'], ['manual', 'legacy']])
})

test('one session moves between groups as the host updates it, without clearing read state locally', () => {
  for (const [status, state, group] of [
    [{ pendingInteraction: 'approval', running: true }, 'approval', 'pending'],
    [{ running: true }, 'running', 'running'],
    [{ unread: 'done' }, 'done', 'done'],
    [{}, undefined, undefined],
  ]) {
    const tab = Object.freeze({ id: 'a', ...status })
    assert.equal(tabState(tab), state)
    const groups = groupTasks([tab])
    assert.deepEqual(taskOrder.filter(key => groups[key].length), group ? [group] : [])
  }
})
