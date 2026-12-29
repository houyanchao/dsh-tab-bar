import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unrun } from 'unrun'
import { createTabController, EMPTY_PANEL_ID } from '../src/client/controller.ts'
import { groupTasks, tabState } from '../src/client/taskGroups.ts'

const { module: { createNavigationTabs } } = await unrun({
  path: new URL('../src/client/navigationTabs.tsx', import.meta.url),
  inputOptions: { moduleTypes: { '.css': 'empty' } },
})

function store(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) },
    set(next) { value = next; for (const fn of listeners) fn() },
    listenerCount: () => listeners.size,
  }
}

function workspace(id, sessionIds = []) {
  return { workspaceId: id, path: '/' + id, sessionIds, createdAt: '2026-01-01T00:00:00Z' }
}

// Model the published host navigation semantics. In 0.2 a new main lease is
// acquired first, then the previous main lease is released, then the panel opens.
function host(modern, initial = ['a', 'b', 'c'], items = [workspace('project', initial)]) {
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => data.get(key) ?? null, setItem: (key, v) => data.set(key, v) },
  })
  const byId = Object.fromEntries(initial.map(id => [id, { id, updatedAt: 0, title: id.toUpperCase(), retainedBy: {} }]))
  const list = store({ phase: 'ready', byId, ...(!modern ? { current: undefined } : {}) })
  const wsList = store({ phase: 'ready', items, archivedSessionIds: [] })
  const panel = store({ activePanelId: null })
  let current
  let nav = new AbortController()
  let counter = 0
  const createCalls = []
  const retainCounts = new Map()
  function row(id, patch) {
    const state = list.getSnapshot()
    list.set({ ...state, byId: { ...state.byId, [id]: { ...state.byId[id], ...patch } } })
  }
  function selectPanel(id) { nav.abort(); panel.set({ activePanelId: id }) }
  function open(id, reveal = true) {
    if (!list.getSnapshot().byId[id]) throw new Error('unknown session')
    if (modern) {
      row(id, { retainedBy: { mainView: id === current ? 2 : 1 } })
      if (current) row(current, { retainedBy: current === id ? { mainView: 1 } : {} })
    } else {
      list.set({ ...list.getSnapshot(), current: id })
    }
    current = id
    if (reveal) selectPanel(null)
  }
  const sessions = {
    list,
    async create(opts) {
      createCalls.push(opts)
      const id = 'new-' + ++counter
      row(id, { id, cwd: opts.cwd, blank: true, updatedAt: counter, retainedBy: {} })
      if (opts.workspaceId) {
        const work = wsList.getSnapshot()
        wsList.set({ ...work, items: work.items.map(item => item.workspaceId === opts.workspaceId
          ? { ...item, sessionIds: [...item.sessionIds, id] }
          : item) })
      }
      return id
    },
  }
  if (modern) sessions.retain = (id, { source }) => {
    assert.equal(source, 'dsh-tab-bar')
    retainCounts.set(id, (retainCounts.get(id) ?? 0) + 1)
    return { ready: Promise.resolve(), release: () => retainCounts.set(id, retainCounts.get(id) - 1) }
  }
  else sessions.clear = () => { current = undefined; list.set({ ...list.getSnapshot(), current: undefined }) }
  return {
    ctx: {
      sessions,
      layout: {
        selectPanel,
        get navigation() { return nav },
        beginNavigation() { nav.abort(); nav = new AbortController(); return nav.signal },
        ...(modern ? { panelInfo: panel } : {}),
      },
      workspaces: { list: wsList },
      uiWorkspace: { openSession: open },
    },
    list, wsList, panel, data, createCalls, open, row, retainCounts,
  }
}

function mount(h, navigation) {
  const c = createTabController(h.ctx, navigation)
  const report = () => c.observePanel(h.panel.getSnapshot().activePanelId)
  const off = h.panel.subscribe(report)
  report()
  return { ...c, dispose() { off(); c.dispose() } }
}

const flush = () => Promise.resolve()
const ids = c => c.getSnapshot().tabs.map(t => t.id)
const closedIds = c => c.getSnapshot().recentlyClosed.map(t => t.id)
const pinnedIds = c => c.getSnapshot().tabs.filter(t => t.pinned).map(t => t.id)

// Direct feed changes model the sidebar or a different window. Only explicit
// tab commands should also reach the workspace service.
function addHostPins(h, initial = []) {
  const calls = []
  const current = () => h.wsList.getSnapshot().pinnedSessionIds
  const publish = pinnedSessionIds => h.wsList.set({ ...h.wsList.getSnapshot(), pinnedSessionIds })
  publish(initial)
  h.ctx.uiWorkspace.pinSession = async id => {
    calls.push(['pin', id])
    publish([id, ...current().filter(other => other !== id)])
  }
  h.ctx.uiWorkspace.unpinSession = async id => {
    calls.push(['unpin', id])
    publish(current().filter(other => other !== id))
  }
  return { calls, current, publish }
}

function addDraftInputs(h, structured = false) {
  const inputs = new Map()
  const fileOwners = new Map()
  function inputFor({ id }) {
    let input = inputs.get(id)
    if (input) return input
    const state = store({ draft: '', phase: 'plain', queue: [], attachmentIds: [] })
    const update = patch => state.set({ ...state.getSnapshot(), ...patch })
    let draftSnapshot = { text: '', references: [] }
    input = {
      state, update,
      setDraft(draft) {
        if (!structured) {
          assert.equal(typeof draft, 'string')
          update({ draft })
          return
        }
        draftSnapshot = typeof draft === 'string' ? { text: draft, references: [] } : draft
        update({ draft: draftSnapshot.text, occurrences: draftSnapshot.references })
      },
      addAttachments(attachmentIds) { update({ attachmentIds: [...state.getSnapshot().attachmentIds, ...attachmentIds] }); return true },
      removeAttachment(id) { update({ attachmentIds: state.getSnapshot().attachmentIds.filter(item => item !== id) }) },
    }
    if (structured) Object.defineProperty(input, 'draftSnapshot', { get: () => draftSnapshot })
    inputs.set(id, input)
    return input
  }
  h.ctx.sessions.scope = id => h.list.getSnapshot().byId[id] ? { id } : undefined
  h.ctx.sessions.sessionOf = ({ id }) => ({ getSnapshot: () => h.list.getSnapshot().byId[id] })
  h.ctx.conversation = {
    input: { for: inputFor },
    rebindDraftFiles(id, files) { for (const file of files) fileOwners.set(file, id) },
  }
  return { inputFor, fileOwners }
}

function addRefreshTargets(h) {
  const calls = []
  const targets = new Map(Object.keys(h.list.getSnapshot().byId).map(id => {
    const state = store({ blank: false, running: false, openState: 'open' })
    const session = {
      getSnapshot: state.getSnapshot,
      subscribe: state.subscribe,
      async resync() {
        assert.equal(this, session)
        calls.push(id)
      },
    }
    return [id, { ctx: { id }, session, state }]
  }))
  h.ctx.sessions.binding = id => targets.get(id)
  return { calls, targets }
}

test('refresh deduplicates the active session without navigating or changing its draft', async () => {
  const h = host(true, ['a', 'b'])
  const drafts = addDraftInputs(h)
  const { calls, targets } = addRefreshTargets(h)
  const target = targets.get('a')
  const resync = target.session.resync
  let finish
  const gate = new Promise(resolve => { finish = resolve })
  target.session.resync = async function () {
    await resync.call(this)
    await gate
  }
  const c = mount(h)
  c.open('b')
  c.open('a')
  const order = ids(c)
  const draft = drafts.inputFor(target.ctx)
  draft.update({ draft: 'Unsent text', attachmentIds: ['draft-file'] })

  assert.equal(c.canRefresh('a'), true)
  assert.equal(c.canRefresh('b'), false)
  const first = c.refresh('a')
  assert.equal(c.refresh('a'), first)
  await flush()
  assert.deepEqual(calls, ['a'])
  assert.equal(c.getSnapshot().activeId, 'a')
  assert.equal(c.canRefresh('a'), false)

  c.open('b')
  assert.equal(c.refresh('a'), first)
  finish()
  await first
  assert.equal(c.getSnapshot().activeId, 'b')
  assert.deepEqual(ids(c), order)
  assert.deepEqual(calls, ['a'])
  assert.equal(draft.state.getSnapshot().draft, 'Unsent text')
  assert.deepEqual(draft.state.getSnapshot().attachmentIds, ['draft-file'])
  assert.equal(h.retainCounts.get('a'), 1)
  c.dispose()
})

test('refresh rechecks host capability, selection, loading, and sending before rebuilding history', async () => {
  const h = host(false, ['a', 'b'])
  const drafts = addDraftInputs(h)
  const { calls, targets } = addRefreshTargets(h)
  const target = targets.get('a')
  const state = target.state.getSnapshot()
  const c = mount(h)
  c.open('a')

  await assert.rejects(c.refresh('b'), /unavailable/)
  h.ctx.layout.selectPanel('settings')
  assert.equal(c.canRefresh('a'), false)
  await assert.rejects(c.refresh('a'), /unavailable/)
  h.ctx.layout.selectPanel(null)
  h.row('a', { running: true })
  assert.equal(c.canRefresh('a'), false)
  await assert.rejects(c.refresh('a'), /unavailable/)
  h.row('a', { running: false })

  for (const patch of [
    { openState: 'cold' }, { openState: 'loading' }, { running: true },
    { removed: true }, { awaitingFirstTurn: true }, { pendingSubmissions: [{}] },
  ]) {
    target.state.set({ ...state, ...patch })
    assert.equal(c.canRefresh('a'), false)
    await assert.rejects(c.refresh('a'), /unavailable/)
  }
  target.state.set(state)
  drafts.inputFor(target.ctx).update({ phase: 'sending' })
  assert.equal(c.canRefresh('a'), false)
  await assert.rejects(c.refresh('a'), /unavailable/)
  drafts.inputFor(target.ctx).update({ phase: 'plain' })
  delete target.session.resync
  assert.equal(c.canRefresh('a'), false)
  await assert.rejects(c.refresh('a'), /unavailable/)
  assert.deepEqual(calls, [])
  c.dispose()
})

test('active refresh availability follows the session and input without changing the selected tab', async () => {
  const h = host(true, ['a', 'b'])
  const drafts = addDraftInputs(h)
  const { targets } = addRefreshTargets(h)
  const a = targets.get('a')
  const b = targets.get('b')
  const input = drafts.inputFor(a.ctx)
  const ready = a.state.getSnapshot()
  a.state.set({ ...ready, openState: 'loading' })
  const c = mount(h)
  c.open('a')
  assert.equal(c.getSnapshot().refreshableId, null)
  assert.equal(a.state.listenerCount(), 1)
  assert.equal(input.state.listenerCount(), 1)
  const refreshableIds = []
  const stop = c.subscribe(() => refreshableIds.push(c.getSnapshot().refreshableId))

  a.state.set(ready)
  await flush()
  input.update({ draft: 'Unsent draft' })
  await flush()
  input.update({ phase: 'adjudicating' })
  await flush()
  input.update({ phase: 'plain' })
  await flush()
  assert.deepEqual(refreshableIds, ['a', null, 'a'])
  assert.equal(c.getSnapshot().activeId, 'a')
  assert.equal(input.state.getSnapshot().draft, 'Unsent draft')

  c.open('b')
  assert.equal(c.getSnapshot().refreshableId, 'b')
  assert.equal(a.state.listenerCount(), 0)
  assert.equal(input.state.listenerCount(), 0)
  assert.equal(b.state.listenerCount(), 1)
  stop()
  c.dispose()
  assert.equal(b.state.listenerCount(), 0)
})

test('refresh rejects history errors in the host snapshot and remains retryable', async () => {
  const h = host(true, ['a'])
  const { calls, targets } = addRefreshTargets(h)
  const target = targets.get('a')
  const state = target.state.getSnapshot()
  const resync = target.session.resync
  target.session.resync = async () => { target.state.set({ ...state, openState: 'error' }) }
  const c = mount(h)
  c.open('a')

  await assert.rejects(c.refresh('a'), /Could not refresh/)
  assert.equal(c.canRefresh('a'), true)
  target.session.resync = async function () {
    await resync.call(this)
    target.state.set(state)
  }
  await c.refresh('a')
  assert.deepEqual(calls, ['a'])
  assert.equal(c.getSnapshot().activeId, 'a')
  c.dispose()
})

test('moving a blank tab changes its workspace and transfers its draft and attachment', async () => {
  const h = host(true, ['a', 'c'], [workspace('source', ['a']), workspace('target', ['c'])])
  const drafts = addDraftInputs(h)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('c')
  c.open('a')
  drafts.inputFor({ id: 'a' }).update({ draft: 'Unsent text', attachmentIds: ['draft-file'] })
  assert.equal(c.canMoveBlank('a', 'source'), false)
  assert.equal(c.canMoveBlank('a', 'missing'), false)
  assert.equal(c.canMoveBlank('a', 'target'), true)

  let measured = false
  await c.moveBlank('a', 'target', targetId => {
    measured = true
    assert.equal(targetId, 'new-1')
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.deepEqual(ids(c), ['a', 'c'])
  })
  assert.equal(measured, true)

  const next = c.getSnapshot().activeId
  assert.equal(next, 'new-1')
  assert.deepEqual(ids(c), ['c', 'new-1'])
  assert.equal(c.getSnapshot().tabs[1].workspaceId, 'target')
  assert.deepEqual(h.createCalls, [{ workspaceId: 'target' }])
  assert.equal(drafts.inputFor({ id: next }).state.getSnapshot().draft, 'Unsent text')
  assert.deepEqual(drafts.inputFor({ id: next }).state.getSnapshot().attachmentIds, ['draft-file'])
  assert.equal(drafts.fileOwners.get('draft-file'), next)
  assert.equal(drafts.inputFor({ id: 'a' }).state.getSnapshot().draft, '')
  assert.deepEqual(drafts.inputFor({ id: 'a' }).state.getSnapshot().attachmentIds, [])
  c.dispose()
})

test('moving a blank tab preserves its structured editor document', async () => {
  const h = host(true, ['a'], [workspace('source', ['a']), workspace('target')])
  const drafts = addDraftInputs(h, true)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('a')
  const source = drafts.inputFor({ id: 'a' })
  const draft = {
    text: '/file @controller.ts\n> Context',
    references: [{ source: 'files', ref: '/source/controller.ts', offset: 6, length: 14, label: 'controller.ts', clipboardText: '@controller.ts', appearance: 'file' }],
    command: { token: '/file ' },
    quotes: [{ offset: 21, length: 9, text: 'Context' }],
  }
  source.setDraft(draft)

  await c.moveBlank('a', 'target')

  const target = drafts.inputFor({ id: 'new-1' })
  assert.equal(c.getSnapshot().activeId, 'new-1')
  assert.deepEqual(target.draftSnapshot, draft)
  assert.deepEqual(source.draftSnapshot, { text: '', references: [] })
  c.dispose()
})

test('moves a structure-only draft and protects a destination with structure and no text', async () => {
  const h = host(true, ['a'], [workspace('source', ['a']), workspace('target')])
  const drafts = addDraftInputs(h, true)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('a')
  const source = drafts.inputFor({ id: 'a' })
  const firstTarget = drafts.inputFor({ id: 'new-1' })
  const sourceDraft = { text: '', references: [], command: { token: '/file ' } }
  const targetDraft = { text: '', references: [], command: { token: '/goal ' } }
  source.setDraft(sourceDraft)
  firstTarget.setDraft(targetDraft)

  await assert.rejects(c.moveBlank('a', 'target'), /destination already has a draft/)
  assert.deepEqual(ids(c), ['a'])
  assert.deepEqual(source.draftSnapshot, sourceDraft)
  assert.deepEqual(firstTarget.draftSnapshot, targetDraft)

  await c.moveBlank('a', 'target')
  assert.deepEqual(drafts.inputFor({ id: 'new-2' }).draftSnapshot, sourceDraft)
  assert.deepEqual(source.draftSnapshot, { text: '', references: [] })
  c.dispose()
})

test('leaves a structured draft and its attachments in the source after failed destination navigation', async () => {
  const h = host(true, ['a'], [workspace('source', ['a']), workspace('target')])
  const drafts = addDraftInputs(h, true)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('a')
  const source = drafts.inputFor({ id: 'a' })
  const draft = { text: '> Context', references: [], quotes: [{ offset: 0, length: 9, text: 'Context' }] }
  source.setDraft(draft)
  source.addAttachments(['draft-file'])
  h.ctx.conversation.rebindDraftFiles('a', ['draft-file'])
  h.ctx.uiWorkspace.openSession = () => { throw new Error('Destination unavailable') }

  await assert.rejects(c.moveBlank('a', 'target'), /Destination unavailable/)

  const target = drafts.inputFor({ id: 'new-1' })
  assert.deepEqual(ids(c), ['a'])
  assert.deepEqual(source.draftSnapshot, draft)
  assert.deepEqual(source.state.getSnapshot().attachmentIds, ['draft-file'])
  assert.deepEqual(target.draftSnapshot, { text: '', references: [] })
  assert.deepEqual(target.state.getSnapshot().attachmentIds, [])
  assert.equal(drafts.fileOwners.get('draft-file'), 'a')
  c.dispose()
})

test('keeps a draft with references on a host that only accepts plain text', async () => {
  const h = host(false, ['a'], [workspace('source', ['a']), workspace('target')])
  const drafts = addDraftInputs(h)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('a')
  const source = drafts.inputFor({ id: 'a' })
  const occurrences = [{ source: 'files', ref: '/source/controller.ts', occurrenceId: 1 }]
  source.update({ draft: '@controller.ts', occurrences })

  await assert.rejects(c.moveBlank('a', 'target'), /cannot transfer a structured draft/)

  assert.deepEqual(ids(c), ['a'])
  assert.deepEqual(h.createCalls, [])
  assert.equal(source.state.getSnapshot().draft, '@controller.ts')
  assert.deepEqual(source.state.getSnapshot().occurrences, occurrences)
  c.dispose()
})

for (const [before, order] of [['c', ['b', 'new-1', 'c']], [null, ['b', 'c', 'new-1']]]) {
  test('moving a blank tab honors the previewed destination ' + (before ?? 'end'), async () => {
    const h = host(true, ['a', 'b', 'c'], [workspace('source', ['a']), workspace('target', ['b', 'c'])])
    addDraftInputs(h)
    h.row('a', { blank: true })
    const c = mount(h)
    for (const id of ['a', 'b', 'c', 'a']) c.open(id)
    await c.moveBlank('a', 'target', undefined, before)
    assert.deepEqual(ids(c), order)
    c.dispose()
  })
}

test('leaves the original tab when the source is sending or destination creation fails', async () => {
  const h = host(false, ['a'], [workspace('source', ['a']), workspace('target')])
  const drafts = addDraftInputs(h)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('a')
  drafts.inputFor({ id: 'a' }).update({ phase: 'sending', draft: 'Still here' })
  await assert.rejects(c.moveBlank('a', 'target'), /blank draft/)
  assert.deepEqual(h.createCalls, [])
  drafts.inputFor({ id: 'a' }).update({ phase: 'plain' })
  h.ctx.sessions.create = async () => { throw new Error('Unavailable workspace') }
  await assert.rejects(c.moveBlank('a', 'target'), /Unavailable workspace/)
  assert.deepEqual(ids(c), ['a'])
  assert.equal(drafts.inputFor({ id: 'a' }).state.getSnapshot().draft, 'Still here')
  c.dispose()
})

test('rechecks that the original is blank when a move races with the first message', async () => {
  const h = host(false, ['a'], [workspace('source', ['a']), workspace('target')])
  const drafts = addDraftInputs(h)
  h.row('a', { blank: true })
  const c = mount(h)
  c.open('a')
  const draft = drafts.inputFor({ id: 'a' })
  draft.setDraft('Unsent text')
  const create = h.ctx.sessions.create
  h.ctx.sessions.create = async options => {
    const id = await create(options)
    h.row('a', { blank: false })
    return id
  }

  await c.moveBlank('a', 'target')

  assert.deepEqual(ids(c), ['a'])
  assert.equal(draft.state.getSnapshot().draft, 'Unsent text')
  assert.equal(drafts.inputFor({ id: 'new-1' }).state.getSnapshot().draft, '')
  c.dispose()
})

test('workspace colors last only while a group is open, without reading or rewriting saved colors', async t => {
  const h = projectWindow(true)
  const legacy = 'dsh-tab-bar.workspace-colors.v1'
  const saved = 'dsh-tab-bar.workspace-colors.v2'
  h.data.set(legacy, JSON.stringify([['board', 3]]))
  h.data.set(saved, JSON.stringify([['site', 'orange']]))
  const accesses = []
  for (const method of ['getItem', 'setItem']) {
    const original = localStorage[method]
    localStorage[method] = (key, ...args) => {
      if (key === legacy || key === saved) accesses.push([method, key])
      return original(key, ...args)
    }
  }
  const c = mount(h)
  t.after(() => c.dispose())
  const groups = () => [...new Set(c.getSnapshot().tabs.map(tab => tab.workspaceId))]
  const slots = () => c.getSnapshot().workspaceColorSlots
  c.open('chart')
  assert.deepEqual(groups(), ['board'])
  assert.equal(slots().get('board'), 0)
  c.open('api')
  const both = slots()
  assert.deepEqual(both, new Map([['board', 0], ['site', 1]]))
  c.open('home')
  c.open('loose')
  c.toggleGroup('site')
  assert.deepEqual(groups(), ['site', 'board', ''])
  assert.equal(slots(), both)

  const work = h.wsList.getSnapshot()
  h.wsList.set({ ...work, items: [...work.items].reverse() })
  await flush()
  assert.deepEqual(groups(), ['board', 'site', ''])
  assert.equal(slots(), both)
  c.close('api')
  assert.equal(slots(), both)
  c.close('chart')
  assert.deepEqual(groups(), ['site', ''])
  assert.deepEqual([...slots()], [['site', 1]])
  c.open('metrics')
  assert.deepEqual(groups(), ['board', 'site', ''])
  assert.deepEqual(slots(), both)
  assert.deepEqual(accesses, [])
})

test('a fresh controller allocates in restored strip order rather than remembering opening order', () => {
  const first = projectWindow(true)
  const c = mount(first)
  c.open('chart')
  c.open('home')
  assert.equal(c.getSnapshot().workspaceColorSlots.get('site'), 1)
  c.dispose()
  const second = projectWindow(true)
  for (const [key, value] of first.data) second.data.set(key, value)
  const restored = mount(second)
  assert.deepEqual(restored.getSnapshot().workspaceColorSlots, new Map([['site', 0], ['board', 1]]))
  restored.dispose()
})

test('new tabs reserve a color on first paint and release it if creation fails', async t => {
  const h = projectWindow(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('chart')
  const fail = Promise.withResolvers()
  const failed = c.create('site', () => fail.promise)
  assert.equal(c.getSnapshot().workspaceColorSlots.get('site'), 1)
  fail.reject(new Error('failed to create'))
  await assert.rejects(failed, /failed to create/)
  assert.deepEqual([...c.getSnapshot().workspaceColorSlots], [['board', 0]])
  const creation = c.create('site', () => Promise.resolve())
  const preview = c.getSnapshot().workspaceColorSlots
  assert.equal(preview.get('site'), 1)
  await creation
  assert.equal(c.getSnapshot().workspaceColorSlots, preview)
})

test('a failed close retains its color even when an earlier color is free', async t => {
  const h = projectWindow(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('chart')
  c.open('loose')
  c.open('home')
  c.close('chart')
  assert.equal(c.getSnapshot().workspaceColorSlots.get('site'), 1)
  h.ctx.uiWorkspace.openSession = () => { throw new Error('could not navigate') }
  await assert.rejects(c.closeAfterPaint('home', () => Promise.resolve()), /could not navigate/)
  assert.equal(c.getSnapshot().workspaceColorSlots.get('site'), 1)
})

test('a failed background creation releases its slot without recoloring a later creation', async t => {
  const h = projectWindow(true)
  const c = mount(h)
  t.after(() => c.dispose())
  const first = Promise.withResolvers()
  const second = Promise.withResolvers()
  const failed = c.create('site', () => first.promise)
  const pending = c.create('board', () => second.promise)
  assert.equal(c.getSnapshot().workspaceColorSlots.get('board'), 1)
  first.reject(new Error('offline'))
  await assert.rejects(failed, /offline/)
  assert.deepEqual([...c.getSnapshot().workspaceColorSlots], [['board', 1]])
  second.resolve()
  await pending
  c.open('home')
  assert.deepEqual(c.getSnapshot().workspaceColorSlots, new Map([['site', 0], ['board', 1]]))
})

test('opening history shows the group in its final position before the first paint', async t => {
  const h = projectWindow(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('chart')
  c.open('loose')
  const paint = Promise.withResolvers()
  const opening = c.openAfterPaint('home', () => paint.promise)
  assert.deepEqual(ids(c), ['home', 'chart', 'loose'])
  const preview = c.getSnapshot().workspaceColorSlots
  assert.deepEqual(preview, new Map([['site', 1], ['board', 0]]))
  h.list.set({ ...h.list.getSnapshot() })
  await flush()
  assert.deepEqual(ids(c), ['home', 'chart', 'loose'])
  paint.resolve()
  await opening
  assert.deepEqual(ids(c), ['home', 'chart', 'loose'])
  assert.equal(c.getSnapshot().workspaceColorSlots, preview)
})

for (const modern of [false, true]) {
  const version = modern ? '0.2' : '0.1'
  test(version + ' selects and closes immediately, applying only the latest navigation after paint', async () => {
    const h = host(modern)
    const c = mount(h)
    for (const id of ['a', 'b', 'c', 'a']) c.open(id)
    const opens = []
    h.ctx.uiWorkspace.openSession = id => { opens.push(id); h.open(id) }
    const paint = Promise.withResolvers()
    const first = c.openAfterPaint('b', () => paint.promise)
    assert.equal(c.getSnapshot().pendingSelectionId, 'b')
    assert.equal(c.getSnapshot().activeId, 'b')
    const close = c.closeAfterPaint('b', () => paint.promise)
    assert.deepEqual(ids(c), ['a', 'c'])
    assert.equal(c.getSnapshot().activeId, 'c')
    const last = c.openAfterPaint('a', () => paint.promise)
    h.row('a', { title: 'host update before paint' })
    await flush()
    assert.deepEqual(ids(c), ['a', 'c'])
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.deepEqual(opens, [])
    paint.resolve()
    await Promise.all([first, close, last])
    assert.deepEqual(opens, ['a'])
    assert.deepEqual(ids(c), ['a', 'c'])
    assert.equal(c.getSnapshot().pendingSelectionId, undefined)
    c.dispose()
  })

  test(version + ' rolls an optimistic close back on failure and leaves a newer sidebar selection alone', async () => {
    const h = host(modern)
    const c = mount(h)
    for (const id of ['a', 'b', 'c']) c.open(id)
    h.ctx.uiWorkspace.openSession = () => { throw new Error('could not navigate') }
    const close = c.closeAfterPaint('c', () => Promise.resolve())
    assert.deepEqual(ids(c), ['a', 'b'])
    assert.equal(c.getSnapshot().activeId, 'b')
    await assert.rejects(close, /could not navigate/)
    assert.deepEqual(ids(c), ['a', 'b', 'c'])
    assert.equal(c.getSnapshot().activeId, 'c')
    const paint = Promise.withResolvers()
    const pending = c.openAfterPaint('a', () => paint.promise)
    h.open('b')
    await flush()
    assert.equal(c.getSnapshot().activeId, 'b')
    assert.equal(c.getSnapshot().pendingSelectionId, undefined)
    paint.resolve()
    await pending
    assert.equal(c.getSnapshot().activeId, 'b')
    c.dispose()
  })

  test(version + ' a stale selected-session feed cannot restore a just-closed tab', async () => {
    const h = host(modern)
    const c = mount(h)
    for (const id of ['a', 'b', 'c']) c.open(id)
    const opens = []
    h.ctx.uiWorkspace.openSession = id => { opens.push(id); h.ctx.layout.selectPanel(null) }
    await c.closeAfterPaint('c', () => Promise.resolve())
    assert.deepEqual(opens, ['b'])
    h.row('c', { title: 'stale host selection' })
    await flush()
    assert.deepEqual(ids(c), ['a', 'b'])
    assert.equal(c.getSnapshot().activeId, 'b')
    // A deliberate re-selection of the same old session in the sidebar is authoritative.
    h.open('c')
    await flush()
    assert.deepEqual(ids(c), ['a', 'b', 'c'])
    assert.equal(c.getSnapshot().activeId, 'c')
    c.dispose()
  })

  test(version + ' does not let an older delayed host selection replace a newer tab selection', async () => {
    const h = host(modern)
    const c = mount(h)
    for (const id of ['a', 'b', 'c', 'a']) c.open(id)
    h.ctx.uiWorkspace.openSession = () => h.ctx.layout.selectPanel(null)
    await c.openAfterPaint('b', () => Promise.resolve())
    await c.openAfterPaint('c', () => Promise.resolve())
    for (const id of ['a', 'b', 'c']) {
      const list = h.list.getSnapshot()
      if (modern) {
        const byId = Object.fromEntries(Object.entries(list.byId).map(([key, row]) =>
          [key, { ...row, retainedBy: key === id ? { mainView: 1 } : {} }]))
        h.list.set({ ...list, byId })
      } else h.list.set({ ...list, current: id })
      await flush()
      assert.equal(c.getSnapshot().activeId, 'c')
    }
    c.dispose()
  })

  test(version + ' keeps a group close behind the global page and lets a later creation take focus', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    for (const id of ['api', 'home', 'chart', 'metrics', 'loose', 'home']) c.open(id)
    h.ctx.layout.selectPanel('plugins')
    const paint = Promise.withResolvers()
    const close = c.closeToRightAfterPaint('api', true, () => paint.promise)
    assert.deepEqual(ids(c), ['api', 'chart', 'metrics', 'loose'])
    assert.equal(c.getSnapshot().activeId, 'api')
    assert.equal(c.getSnapshot().pendingSelectionId, undefined)
    const original = h.ctx.sessions.create
    const created = Promise.withResolvers()
    h.ctx.sessions.create = async options => { await created.promise; return original(options) }
    const creation = c.create('site')
    paint.resolve()
    await close
    assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
    assert.ok(!ids(c).includes('home'))
    created.resolve()
    await creation
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.ok(!ids(c).includes('home'))
    c.dispose()
  })

  test(version + ' closes a collapsed workspace in one edit and skips other collapsed groups when selecting a neighbor', async t => {
    const h = projectWindow(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    for (const id of ['api', 'chart', 'loose', 'home']) c.open(id)
    c.toggleGroup('site')
    c.toggleGroup('board')
    const open = t.mock.method(h.ctx.uiWorkspace, 'openSession')
    const paint = Promise.withResolvers()
    const close = c.closeGroupAfterPaint('site', () => paint.promise)
    assert.deepEqual(ids(c), ['chart', 'loose'])
    assert.equal(c.getSnapshot().activeId, 'loose')
    assert.equal(open.mock.callCount(), 0)
    paint.resolve()
    await close
    assert.deepEqual(open.mock.calls.map(call => call.arguments), [['loose']])
    assert.deepEqual(JSON.parse(h.data.get('dsh-tab-bar.window.v1')).ids, ['chart', 'loose'])
    assert.equal(c.getSnapshot().workspaceColorSlots.has('site'), false)
    assert.deepEqual(c.getWorkspaceSessions('site').map(row => row.id).sort(), ['api', 'home'])
  })

  test(version + ' closing a background workspace preserves selection and ignores missing or ungrouped targets', async t => {
    const h = projectWindow(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    for (const id of ['loose', 'home', 'api', 'chart']) c.open(id)
    const open = t.mock.method(h.ctx.uiWorkspace, 'openSession')
    await c.closeGroupAfterPaint('site', flush)
    for (const id of ['', 'missing', 'site']) await c.closeGroupAfterPaint(id, assert.fail)
    assert.deepEqual(ids(c), ['chart', 'loose'])
    assert.equal(c.getSnapshot().activeId, 'chart')
    assert.equal(open.mock.callCount(), 0)
  })

  test(version + ' closing the final workspace keeps the selected tool panel or opens the empty page', async t => {
    const h = host(modern)
    const navigation = cachedNavigation()
    navigation.set([{ id: 'market' }, { id: 'settings' }])
    const c = mount(h, navigation)
    t.after(() => c.dispose())
    for (const panel of ['settings', null]) {
      c.open('a')
      c.open('b')
      h.ctx.layout.selectPanel(panel)
      const close = c.closeGroupAfterPaint('project', flush, panel)
      assert.equal(c.getSnapshot().pendingPanelId, panel)
      await close
      assert.deepEqual(ids(c), [])
      assert.equal(h.panel.getSnapshot().activePanelId, panel ?? EMPTY_PANEL_ID)
    }
  })

  test(version + ' closing the last session selects the first remaining navigation tab', async t => {
    const h = host(modern)
    const navigation = cachedNavigation()
    navigation.set([{ id: 'market', title: 'Marketplace' }, { id: 'settings', title: 'Settings' }])
    const c = mount(h, navigation)
    t.after(() => c.dispose())
    c.open('a')
    c.open('b')
    await c.closeAfterPaint('b', flush)
    assert.equal(c.getSnapshot().activeId, 'a')
    const paint = Promise.withResolvers()
    const close = c.closeAfterPaint('a', () => paint.promise)
    assert.deepEqual(ids(c), [])
    assert.equal(c.getSnapshot().pendingPanelId, 'market')
    assert.equal(h.panel.getSnapshot().activePanelId, null)
    const transitions = []
    h.panel.subscribe(() => transitions.push(h.panel.getSnapshot().activePanelId))
    paint.resolve()
    await close
    assert.deepEqual(transitions, ['market'])
    assert.equal(c.getSnapshot().pendingPanelId, undefined)
    assert.deepEqual(ids(c), [])
    c.dispose()
    const reloaded = mount(h, navigation)
    t.after(() => reloaded.dispose())
    assert.equal(h.panel.getSnapshot().activePanelId, 'market')
    assert.deepEqual(ids(reloaded), [])
    reloaded.open('b')
    assert.equal(reloaded.getSnapshot().activeId, 'b')
    assert.equal(h.panel.getSnapshot().activePanelId, null)
  })

  test(version + ' closing the last background session keeps the selected navigation tab', async t => {
    const h = host(modern)
    const navigation = cachedNavigation()
    navigation.set([{ id: 'market', title: 'Marketplace' }, { id: 'settings', title: 'Settings' }])
    const c = mount(h, navigation)
    t.after(() => c.dispose())
    c.open('a')
    h.ctx.layout.selectPanel('settings')
    await c.closeAfterPaint('a', flush, 'settings')
    assert.equal(h.panel.getSnapshot().activePanelId, 'settings')
    assert.deepEqual(ids(c), [])
    await c.openAfterPaint('a', flush)
    assert.equal(h.panel.getSnapshot().activePanelId, null)
    assert.equal(c.getSnapshot().activeId, 'a')
  })

  test(version + ' a newer sidebar selection wins over the last-session panel fallback', async t => {
    const h = host(modern)
    const navigation = cachedNavigation()
    navigation.set([{ id: 'market', title: 'Marketplace' }])
    const c = mount(h, navigation)
    t.after(() => c.dispose())
    c.open('a')
    const paint = Promise.withResolvers()
    const close = c.closeAfterPaint('a', () => paint.promise)
    h.open('b')
    assert.equal(c.getSnapshot().pendingPanelId, undefined)
    paint.resolve()
    await close
    assert.deepEqual(ids(c), ['b'])
    assert.equal(h.panel.getSnapshot().activePanelId, null)
  })

  test(version + ' a panel interrupting a close does not bring the closed session back on restart', async t => {
    for (const other of [false, true]) {
      const h = host(modern)
      const c = mount(h)
      if (other) c.open('b')
      c.open('a')
      const paint = Promise.withResolvers()
      const closing = c.closeAfterPaint('a', () => paint.promise)
      h.ctx.layout.selectPanel('settings')
      paint.resolve()
      await closing
      assert.equal(h.panel.getSnapshot().activePanelId, 'settings')
      assert.deepEqual(ids(c), other ? ['b'] : [])
      c.dispose()

      const next = host(modern)
      for (const [key, value] of h.data) next.data.set(key, value)
      next.open('a') // The host kept the old selection behind the panel.
      const navigation = cachedNavigation('settings')
      navigation.set([{ id: 'settings', title: 'Settings' }])
      const restored = mount(next, navigation)
      t.after(() => restored.dispose())
      assert.deepEqual(ids(restored), other ? ['b'] : [])
      assert.equal(restored.getSnapshot().activeId, other ? 'b' : null)
      if (!other) assert.equal(next.panel.getSnapshot().activePanelId, 'settings')
      next.open('a') // Explicitly reopening the same session must still work.
      await flush()
      assert.equal(restored.getSnapshot().activeId, 'a')
    }
  })

  test(version + ' waits for the initial selection before rejecting a stale closed session', async t => {
    for (const selection of ['a', 'c']) {
      const h = host(modern)
      h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['b'], closedSessionId: 'a' }))
      const open = t.mock.method(h.ctx.uiWorkspace, 'openSession')
      const c = mount(h)
      t.after(() => c.dispose())
      assert.equal(open.mock.callCount(), 0)
      // During startup DSH can publish a main session without navigating.
      h.open(selection, false)
      await flush()
      assert.deepEqual(ids(c), selection === 'a' ? ['b'] : ['b', 'c'])
      assert.equal(c.getSnapshot().activeId, selection === 'a' ? 'b' : 'c')
      assert.equal(open.mock.callCount(), selection === 'a' ? 1 : 0)
    }
  })

  test(version + ' restoring a blank session does not reopen a closed tab or cancel the host', async t => {
    for (const hostFirst of [false, true]) for (const exposeSignal of [false, true]) {
      const h = host(modern)
      if (!exposeSignal) delete h.ctx.layout.navigation
      h.row('a', { blank: true, cwd: '/project' })
      h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['b'], closedSessionId: 'a' }))
      const before = hostFirst ? h.ctx.layout.beginNavigation() : undefined
      const c = mount(h)
      t.after(() => c.dispose())
      // DSH can start an async blank restore on either side of the plugin mount.
      // It acquires the main session but preserves the existing panel.
      const restore = before ?? h.ctx.layout.beginNavigation()
      assert.equal(restore.aborted, false)
      h.open('a', false)
      await flush()
      assert.deepEqual(ids(c), ['b'])
      assert.equal(c.getSnapshot().activeId, 'b')
      h.open('a')
      await flush()
      assert.equal(c.getSnapshot().activeId, 'a')
    }
  })

  test(version + ' an interrupted close never takes priority over newer startup navigation', async t => {
    for (const action of ['panel', 'reopen', 'create', 'open']) {
      const h = host(modern)
      h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['b'], closedSessionId: 'a' }))
      const work = h.wsList.getSnapshot()
      h.wsList.set({ ...work, phase: 'pending' })
      h.open('a')
      const c = mount(h)
      t.after(() => c.dispose())
      const paint = Promise.withResolvers()
      const opening = action === 'open' && c.openAfterPaint('c', () => paint.promise)
      const creation = action === 'create' && c.create(undefined, () => paint.promise)
      const panel = action === 'panel' && c.beginPanelNavigation()
      if (action === 'reopen') h.open('a')
      h.wsList.set(work)
      await flush()
      if (panel) {
        assert.equal(panel.aborted, false)
        c.selectPanel('settings')
        await flush()
        assert.deepEqual(ids(c), ['b'])
      } else if (creation || opening) {
        paint.resolve()
        await (creation || opening)
        const target = creation ? 'new-1' : 'c'
        assert.deepEqual(ids(c), ['b', target])
        assert.equal(c.getSnapshot().activeId, target)
      } else assert.equal(c.getSnapshot().activeId, 'a')
    }
  })

  test(version + ' does not reopen a panel already closing with the last session', async t => {
    const h = host(modern)
    const navigation = cachedNavigation()
    navigation.set([{ id: 'market', title: 'Marketplace' }])
    const c = mount(h, navigation)
    t.after(() => c.dispose())
    c.open('a')
    h.ctx.layout.selectPanel('market')
    const close = c.closeAfterPaint('a', flush, null)
    assert.equal(c.getSnapshot().pendingPanelId, null)
    await close
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
  })

  test(version + ' a restored window with no sessions waits for its remaining navigation tab', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    for (const delay of [0, 800]) for (const switchAway of [false, true]) {
      const h = host(modern)
      h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: [], empty: true }))
      const navigation = cachedNavigation('market')
      const c = mount(h, navigation)
      t.after(() => c.dispose())
      t.mock.timers.tick(delay)
      if (delay) assert.equal(c.getSnapshot().restoringPanelIds, null)
      if (switchAway) h.open('b')
      navigation.set([{ id: 'market', title: 'Marketplace' }])
      await flush()
      assert.equal(h.panel.getSnapshot().activePanelId, switchAway ? null : 'market')
      assert.deepEqual(ids(c), switchAway ? ['b'] : [])
      assert.equal(navigation.listenerCount(), 0)
    }
  })

  test(version + ' a background blank restore leaves a late panel available unless the user navigates', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    for (const action of ['none', 'sidebar', 'panel', 'open', 'create']) {
      const h = host(modern)
      h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: [], empty: true }))
      h.row('a', { blank: true, cwd: '/project' })
      const navigation = cachedNavigation('market')
      const c = mount(h, navigation)
      t.after(() => c.dispose())
      h.ctx.layout.beginNavigation()
      h.open('a', false)
      await flush()
      t.mock.timers.tick(800)
      const paint = Promise.withResolvers()
      if (action === 'sidebar') h.open('b')
      const signal = action === 'panel' && c.beginPanelNavigation()
      const opening = action === 'open' && c.openAfterPaint('b', () => paint.promise)
      const creating = action === 'create' && c.create(undefined, () => paint.promise)
      navigation.set([{ id: 'market', title: 'Marketplace' }])
      await flush()
      if (signal) {
        assert.equal(signal.aborted, false)
        c.selectPanel('settings')
      }
      paint.resolve()
      await (opening || creating)
      const expected = action === 'none' ? 'market' : action === 'panel' ? 'settings' : null
      assert.equal(h.panel.getSnapshot().activePanelId, expected, action)
      assert.equal(navigation.listenerCount(), 0)
    }
  })

  test(version + ' can roll back a last-tab close after showing an empty strip', async () => {
    const h = host(modern)
    const c = mount(h)
    c.open('a')
    const paint = Promise.withResolvers()
    const close = c.closeAfterPaint('a', () => paint.promise)
    assert.equal(c.getSnapshot().closingLastTab, true)
    assert.deepEqual(ids(c), [])
    h.ctx.layout.selectPanel = () => { throw new Error('empty page unavailable') }
    paint.resolve()
    await assert.rejects(close, /empty page unavailable/)
    assert.deepEqual(ids(c), ['a'])
    assert.deepEqual(closedIds(c), [])
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.equal(c.getSnapshot().closingLastTab, undefined)
    c.dispose()
  })

  test(version + ' keeps creation selected when closing the previous session or its entire group to the right', async t => {
    for (const bulk of [false, true]) {
      const h = host(modern)
      const c = mount(h)
      t.after(() => c.dispose())
      for (const id of ['a', 'b', 'c', 'b']) c.open(id)
      const rpc = Promise.withResolvers()
      const creation = c.create(undefined, () => rpc.promise)
      const request = c.getSnapshot().foregroundCreation
      if (bulk) await c.closeToRightAfterPaint('a', true, flush)
      else await c.closeAfterPaint('b', flush)
      assert.equal(c.getSnapshot().foregroundCreation, request)
      assert.deepEqual(ids(c), bulk ? ['a'] : ['a', 'c'])
      rpc.resolve()
      await creation
      assert.equal(c.getSnapshot().activeId, 'new-1')
      assert.deepEqual(ids(c), bulk ? ['a', 'new-1'] : ['a', 'c', 'new-1'])
    }
  })

  test(version + ' a failed creation honors closes before and after paint, including a closed fallback', async t => {
    for (const closeBeforeFailure of [false, true]) {
      const h = host(modern)
      const c = mount(h)
      t.after(() => c.dispose())
      for (const id of ['a', 'b', 'c', 'b']) c.open(id)
      const paint = Promise.withResolvers()
      const rpc = Promise.withResolvers()
      const closeB = c.closeAfterPaint('b', () => paint.promise)
      h.ctx.sessions.create = () => rpc.promise
      const creation = c.create()
      if (closeBeforeFailure) {
        paint.resolve()
        await closeB
      }
      const closeC = c.closeAfterPaint('c', () => paint.promise)
      rpc.reject(new Error('offline'))
      await assert.rejects(creation, /offline/)
      paint.resolve()
      await Promise.all([closeB, closeC])
      assert.deepEqual(ids(c), ['a'])
      assert.equal(c.getSnapshot().activeId, 'a')
      assert.equal(h.panel.getSnapshot().activePanelId, null)
    }
  })

  test(version + ' restores the empty page after a creation fails behind the last closed tab and allows retry', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    const fail = Promise.withResolvers()
    const creation = c.create(undefined, () => fail.promise)
    await c.closeAfterPaint('a', flush)
    assert.equal(c.getSnapshot().isCreatingTabSelected, true)
    fail.reject(new Error('offline'))
    await assert.rejects(creation, /offline/)
    assert.deepEqual(ids(c), [])
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    await c.create()
    assert.deepEqual(ids(c), ['new-1'])
    assert.equal(c.getSnapshot().activeId, 'new-1')
  })

  test(version + ' a failed creation skips a fallback the host archived while the request was pending', async t => {
    for (const keepA of [true, false]) {
      const h = host(modern)
      const c = mount(h)
      t.after(() => c.dispose())
      for (const id of ['a', 'b', 'c', 'b']) c.open(id)
      const fail = Promise.withResolvers()
      const creation = c.create(undefined, () => fail.promise)
      await c.closeAfterPaint('b', flush)
      h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: keepA ? ['c'] : ['a', 'c'] })
      await flush()
      const opened = []
      h.ctx.uiWorkspace.openSession = id => { opened.push(id); h.open(id) }
      fail.reject(new Error('offline'))
      await assert.rejects(creation, /offline/)
      assert.deepEqual(opened, keepA ? ['a'] : [])
      assert.deepEqual(ids(c), keepA ? ['a'] : [])
      assert.equal(c.getSnapshot().activeId, keepA ? 'a' : null)
      assert.equal(h.panel.getSnapshot().activePanelId, keepA ? null : EMPTY_PANEL_ID)
    }
  })

  test(version + ' a failed background creation respects a later sidebar, panel or creation', async t => {
    for (const next of ['sidebar', 'panel', 'retry']) {
      const h = host(modern)
      const c = mount(h)
      t.after(() => c.dispose())
      c.open('a')
      c.open('b')
      const fail = Promise.withResolvers()
      const creation = c.create(undefined, () => fail.promise)
      await c.closeAfterPaint('b', flush)
      if (next === 'sidebar') h.open('b') // Explicitly reopen the same underlying session.
      else if (next === 'panel') {
        c.beginPanelNavigation()
        c.selectPanel('plugins')
      } else await c.create()
      fail.reject(new Error('offline'))
      await assert.rejects(creation, /offline/)
      if (next === 'sidebar') assert.equal(c.getSnapshot().activeId, 'b')
      else if (next === 'panel') {
        assert.deepEqual(ids(c), ['a'])
        assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
        c.selectPanel(null)
        assert.equal(c.getSnapshot().activeId, 'a')
      } else {
        assert.deepEqual(ids(c), ['a', 'new-1'])
        assert.equal(c.getSnapshot().activeId, 'new-1')
      }
    }
  })

  test(version + ' a failed newer tab selection does not undo an independent background close', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    for (const id of ['a', 'b', 'c', 'a']) c.open(id)
    const paint = Promise.withResolvers()
    const close = c.closeAfterPaint('b', () => paint.promise)
    h.ctx.uiWorkspace.openSession = () => { throw new Error('could not navigate') }
    const select = c.openAfterPaint('c', () => paint.promise)
    paint.resolve()
    await close
    await assert.rejects(select, /could not navigate/)
    assert.deepEqual(ids(c), ['a', 'c'])
    assert.equal(c.getSnapshot().activeId, 'a')
  })

  test(version + ' keeps the closed session hidden while a newer panel waits for its first paint', async () => {
    const h = host(modern)
    const c = mount(h)
    c.open('a')
    c.open('b')
    const paint = Promise.withResolvers()
    const close = c.closeAfterPaint('b', () => paint.promise)
    const panel = c.beginPanelNavigation()
    paint.resolve()
    await close
    assert.equal(panel.aborted, false)
    assert.deepEqual(ids(c), ['a'])
    c.selectPanel('plugins')
    await flush()
    assert.deepEqual(ids(c), ['a'])
    assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
    c.beginPanelNavigation()
    c.selectPanel(null)
    assert.equal(h.panel.getSnapshot().activePanelId, null)
    assert.deepEqual(ids(c), ['a'])
    assert.equal(c.getSnapshot().activeId, 'a')
    c.dispose()
  })

  test(version + ' observes navigation, closes a neighbor, and reopens the last tab from the sidebar', async () => {
    const h = host(modern)
    const c = mount(h)
    for (const id of ['a','b','c','b']) { h.open(id); await flush() }
    assert.deepEqual(ids(c), ['a','b','c'])
    c.close('a')
    assert.equal(c.getSnapshot().activeId, 'b')
    c.close('b')
    assert.equal(c.getSnapshot().activeId, 'c')
    c.close('c')
    assert.deepEqual(ids(c), [])
    assert.equal(c.getSnapshot().activeId, null)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    h.row('c', { title:'Renamed while closed' })
    await flush()
    assert.deepEqual(ids(c), [])
    h.open('c')
    await flush()
    assert.deepEqual(c.getSnapshot().tabs, [{ id: 'c', title: 'Renamed while closed', running: false, workspaceId: 'project' }])
    assert.deepEqual(Object.keys(h.list.getSnapshot().byId), ['a','b','c'])
    c.dispose()
    assert.equal(h.list.listenerCount(), 0)
    assert.equal(h.wsList.listenerCount(), 0)
    assert.equal(h.panel.listenerCount(), 0)
    for (const value of h.retainCounts.values()) assert.equal(value, 0)
  })

  test(version + ' keeps the global page selected while closing its underlying conversation tabs', () => {
    const h = host(modern)
    const c = mount(h)
    for (const id of ['a', 'b', 'c']) c.open(id)
    h.ctx.layout.selectPanel('plugins')
    c.close('c')
    assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
    assert.equal(c.getSnapshot().activeId, 'b')
    assert.deepEqual(ids(c), ['a', 'b'])
    c.closeToRight('a', false)
    assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
    assert.equal(c.getSnapshot().activeId, 'a')
    c.close('a')
    assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
    assert.deepEqual(ids(c), [])
    c.dispose()
  })

  test(version + ' restores tab order after startup, follows renames and archives, and preserves an empty strip', async () => {
    const h = host(modern)
    let c = mount(h)
    c.open('c'); c.open('a')
    const loaded = h.list.getSnapshot()
    c.dispose()
    h.list.set({ ...loaded, current: undefined, phase: 'pending', byId: {} })
    c = mount(h)
    assert.deepEqual(ids(c), ['c','a'])
    h.list.set(loaded); h.row('a', { title:'Renamed' })
    await flush()
    assert.equal(c.getSnapshot().tabs[1].title,'Renamed')
    h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds:['c'] })
    await flush()
    assert.deepEqual(ids(c), ['a'])
    c.close('a')
    c.dispose()
    c = mount(h)
    assert.deepEqual(ids(c), [])
    h.open('a')
    await flush()
    assert.deepEqual(ids(c), ['a'])
    c.dispose()
  })

  test(version + ' makes a fresh blank for every click even when the current session is blank', async () => {
    const h = host(modern)
    const c = mount(h)
    c.open('a')
    c.open('b')
    h.row('b', { blank: true })
    await Promise.all([c.create(), c.create()])
    assert.deepEqual(ids(c), ['a', 'b', 'new-1', 'new-2'])
    assert.deepEqual(h.createCalls, [{ workspaceId: 'project' }, { workspaceId: 'project' }])
    assert.equal(h.panel.getSnapshot().activePanelId, null)
    assert.equal(c.getSnapshot().activeId, 'new-2')
    c.dispose()
  })
}

test('an explicit sidebar reopen wins even when the conversation panel does not change', async t => {
  for (const alreadySelected of [false, true]) {
    const h = host(true)
    h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['b'], closedSessionId: 'a' }))
    const work = h.wsList.getSnapshot()
    h.wsList.set({ ...work, phase: 'pending' })
    if (alreadySelected) h.open('a')
    // Selecting null again need not publish a new panel snapshot.
    const unchanged = h.panel.getSnapshot()
    h.ctx.layout.panelInfo = { getSnapshot: () => unchanged, subscribe: () => () => {} }
    const c = mount(h)
    t.after(() => c.dispose())
    if (!alreadySelected) h.ctx.layout.beginNavigation()
    h.open('a')
    h.wsList.set(work)
    await flush()
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.deepEqual(ids(c), ['b', 'a'])
  }
})

test('restores valid tab IDs in order from partially invalid window state', () => {
  const h = host(true)
  const key = 'dsh-tab-bar.window.v1'
  h.data.set(key, JSON.stringify({ ids: ['b', '', null, 'b', 'a'], recent: ['a', 'missing', 'a'] }))
  const c = mount(h)
  assert.deepEqual(ids(c), ['b', 'a'])
  const saved = JSON.parse(h.data.get(key))
  assert.deepEqual(saved.ids, ['b', 'a'])
  assert.equal(saved.empty, false)
  assert.deepEqual(saved.recent, ['a'])
  c.dispose()
})

test('keeps saved collapse preferences while workspaces load and drops removed workspaces when ready', async () => {
  const h = projectWindow(true)
  const key = 'dsh-tab-bar.window.v1'
  h.data.set(key, JSON.stringify({
    ids: ['api', 'loose'], collapsedWorkspaceIds: ['site', '', 'site', 34, 'removed'],
  }))
  const ready = h.wsList.getSnapshot()
  h.wsList.set({ ...ready, phase: 'pending', items: [] })
  const c = mount(h)
  assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site', 'removed'])
  h.wsList.set(ready)
  await flush()
  assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
  assert.deepEqual(JSON.parse(h.data.get(key)).collapsedWorkspaceIds, ['site'])
  c.dispose()
})

test('moving a tab preserves the selected session and restores the new order after refresh', () => {
  const h = host(true)
  let c = mount(h)
  for (const id of ['a', 'b', 'c']) c.open(id)
  c.move('a', 2)
  c.move('c', 0)
  c.move('missing', 1)
  assert.deepEqual(ids(c), ['c', 'b', 'a'])
  assert.equal(c.getSnapshot().activeId, 'c')
  c.dispose()
  c = mount(h)
  assert.deepEqual(ids(c), ['c', 'b', 'a'])
  c.close('c')
  assert.equal(c.getSnapshot().activeId, 'b')
  c.dispose()
})

test('closing the active tab skips a neighbor that the sidebar just archived', () => {
  const h = host(false)
  const c = mount(h)
  for (const id of ['a', 'b', 'c', 'a']) c.open(id)
  h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['b'] })
  c.close('a')
  assert.deepEqual(ids(c), ['c'])
  assert.equal(c.getSnapshot().activeId, 'c')
  c.dispose()
})

for (const modern of [false, true]) {
  test((modern ? 'shared' : 'legacy') + ' keeps a completion unread behind non-conversation panels until the chat is visible', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    const status = store(new Map())
    if (modern) t.after(c.followStatus(status))
    const setRunning = async running => {
      h.row('a', { running })
      status.set(new Map([['a', { running, completionUnread: false }]]))
      await flush()
    }
    const tab = () => c.getSnapshot().tabs.find(tab => tab.id === 'a')
    c.open('b')
    c.open('a')
    await setRunning(true)
    h.ctx.layout.selectPanel('plugins')
    await flush()
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.equal(tabState(tab()), 'running')
    await setRunning(false)
    assert.equal(tabState(tab()), 'done')
    assert.deepEqual(groupTasks(c.getSnapshot().tabs).done.map(tab => tab.id), ['a'])
    c.beginPanelNavigation()
    c.selectPanel('settings')
    await flush()
    assert.equal(tab().unread, 'done')
    await c.openAfterPaint('b', flush)
    assert.equal(tab().unread, 'done')
    await c.openAfterPaint('a', flush)
    assert.equal(tab().unread, undefined)

    // A selected chat that finished in view must not gain a reminder on leaving it.
    await setRunning(true)
    await setRunning(false)
    c.beginPanelNavigation()
    c.selectPanel('plugins')
    await flush()
    assert.equal(tab().unread, undefined)
    await setRunning(true)
    await setRunning(false)
    assert.equal(tab().unread, 'done')
    c.beginPanelNavigation()
    c.selectPanel(null)
    await flush()
    assert.equal(tab().unread, undefined)
  })
}

for (const eventFirst of [true, false]) {
  test('hidden main chat reports live errors with turn/end ' + (eventFirst ? 'before' : 'after') + ' the idle signal', async t => {
    const h = host(true)
    const { targets } = addRefreshTargets(h)
    const events = store({ change: { kind: 'replace', entries: [] } })
    targets.get('a').eventSource = events
    const c = mount(h)
    t.after(() => c.dispose())
    const state = (running, pendingInteraction) => new Map([['a', { running, completionUnread: false, pendingInteraction }]])
    const status = store(state(true))
    t.after(c.followStatus(status))
    c.open('a')
    const tab = () => c.getSnapshot().tabs.find(tab => tab.id === 'a')
    assert.equal(events.listenerCount(), 0)
    h.ctx.layout.selectPanel('plugins')
    await flush()
    assert.equal(events.listenerCount(), 1)
    status.set(state(true, { kind: 'approval' }))
    await flush()
    assert.equal(tabState(tab()), 'approval')
    const error = { type: 'turn/end', data: { reason: { kind: 'error' } } }
    const finish = () => events.set({ change: { kind: 'append', entries: [{ event: error }] } })
    const idle = () => status.set(state(false))
    if (eventFirst) finish()
    else idle()
    await flush()
    if (eventFirst) idle()
    else finish()
    await flush()
    assert.equal(tab().unread, 'failed')
    assert.deepEqual(groupTasks(c.getSnapshot().tabs).failed.map(tab => tab.id), ['a'])
    status.set(state(true))
    await flush()
    assert.equal(tab().unread, undefined)
    events.set({ change: { kind: 'replace', entries: [{ event: error }] } })
    idle()
    await flush()
    assert.equal(tab().unread, 'done')
    c.selectPanel(null)
    await flush()
    assert.equal(tab().unread, undefined)
    assert.equal(events.listenerCount(), 0)
    h.ctx.layout.selectPanel('plugins')
    await flush()
    assert.equal(tab().unread, undefined)
    c.dispose()
    assert.equal(events.listenerCount(), 0)
  })
}

test('a shared reminder after leaving a tool panel hands read control back to the host', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const status = store(new Map([['a', { running: true, completionUnread: false }]]))
  t.after(c.followStatus(status))
  h.ctx.layout.selectPanel('plugins')
  await flush()
  status.set(new Map([['a', { running: false, completionUnread: false }]]))
  await flush()
  assert.equal(c.getSnapshot().tabs[0].unread, 'done')
  c.open('b')
  status.set(new Map([['a', { running: false, completionUnread: true, completionFailed: true }]]))
  await flush()
  assert.equal(c.getSnapshot().tabs[0].unread, 'failed')
  status.set(new Map([['a', { running: false, completionUnread: false }]]))
  await flush()
  assert.equal(c.getSnapshot().tabs[0].unread, undefined)
})

test('panel completion survives refresh and is forgotten on close', async t => {
  const h = host(true)
  const c = mount(h)
  c.open('a')
  c.open('b')
  h.row('b', { running: true })
  h.ctx.layout.selectPanel('plugins')
  await flush()
  h.row('b', { running: false })
  await flush()
  c.dispose()
  const again = mount(h)
  t.after(() => again.dispose())
  t.after(again.followStatus(store(new Map([['b', { running: false, completionUnread: false }]]))))
  assert.equal(again.getSnapshot().tabs.find(tab => tab.id === 'b').unread, 'done')
  again.close('b')
  assert.equal(JSON.parse(h.data.get('dsh-tab-bar.window.v1')).panelUnread, undefined)
})

test('a background run that finishes stays unread until its tab is opened, and survives a refresh', async () => {
  const h = host(true)
  const c = mount(h)
  for (const id of ['a', 'b', 'c']) c.open(id)
  const unread = () => c.getSnapshot().tabs.filter(tab => tab.unread).map(tab => [tab.id, tab.unread])
  h.row('a', { running: true })
  h.row('c', { running: true })
  await flush()
  assert.deepEqual(unread(), [])
  h.row('a', { running: false })
  h.row('c', { running: false })
  await flush()
  assert.deepEqual(unread(), [['a', 'done']])

  c.dispose()
  const again = mount(h)
  assert.deepEqual(again.getSnapshot().tabs.filter(tab => tab.unread).map(tab => tab.id), ['a'])
  again.open('a')
  assert.deepEqual(again.getSnapshot().tabs.filter(tab => tab.unread), [])
  again.open('c')
  h.row('a', { running: true })
  await flush()
  h.row('a', { running: false })
  await flush()
  assert.equal(again.getSnapshot().tabs.find(tab => tab.id === 'a').unread, 'done')
  h.row('a', { running: true })
  await flush()
  assert.equal(again.getSnapshot().tabs.find(tab => tab.id === 'a').unread, undefined)
  again.dispose()
})

test('0.1 reads the catalog completion when a background run starts and finishes before the next sync', async () => {
  const h = host(false)
  const c = mount(h)
  c.open('a')
  c.open('b')
  h.row('a', { running: true })
  h.row('a', { running: false, completed: true })
  await flush()
  assert.equal(c.getSnapshot().tabs[0].unread, 'done')
  c.dispose()

  // Reload resets the host's in-memory completion record.
  h.row('a', { completed: undefined })
  const again = mount(h)
  assert.equal(again.getSnapshot().tabs[0].unread, 'done')
  again.open('a')
  again.open('b')
  assert.equal(again.getSnapshot().tabs[0].unread, undefined)
  again.dispose()
})

test('the host read state replaces the local record while it is followed', async () => {
  const h = host(true)
  const c = mount(h)
  for (const id of ['a', 'b', 'c']) c.open(id)
  h.row('a', { running: true })
  await flush()
  h.row('a', { running: false })
  await flush()
  const status = store(new Map([
    ['b', { completionUnread: true, completionFailed: true }],
  ]))
  const stop = c.followStatus(status)
  const unread = () => c.getSnapshot().tabs.filter(tab => tab.unread).map(tab => [tab.id, tab.unread])
  assert.deepEqual(unread(), [['b', 'failed']])
  // The user can mark the currently selected session unread from its menu.
  status.set(new Map([...status.getSnapshot(), ['c', { completionUnread: true }]]))
  await flush()
  assert.deepEqual(unread(), [['b', 'failed'], ['c', 'done']])
  status.set(new Map([['a', { completionUnread: true }]]))
  await flush()
  assert.deepEqual(unread(), [['a', 'done']])
  h.row('a', { running: true })
  await flush()
  assert.deepEqual(unread(), [])
  stop()
  await flush()
  assert.equal(status.listenerCount(), 0)
  assert.deepEqual(unread(), [])
  c.dispose()
})

test('task read actions track shared readiness, permissions and source replacement', async t => {
  const h = host(true)
  const permission = store(false)
  h.ctx.get = name => name === 'remoteAccess' ? {
    source(...args) {
      assert.deepEqual(args, ['session', 'a', 'sessionStatus/mark'])
      return permission
    },
  } : undefined
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const readings = new Map([['a', { completionUnread: true }]])
  const old = store(readings)
  const stopOld = c.followStatus(old)
  const tab = () => c.getSnapshot().tabs[0]
  assert.equal(tab().canMarkRead, undefined)
  const ready = store(false)
  const status = Object.assign(store(readings), { readingReady: ready, mark: () => assert.fail('unauthorized write') })
  c.followStatus(status)
  stopOld()
  assert.equal(old.listenerCount(), 0)
  assert.equal(tab().canMarkRead, undefined)
  ready.set(true)
  await flush()
  assert.equal(tab().canMarkRead, undefined)
  permission.set(true)
  await flush()
  assert.equal(tab().canMarkRead, true)
  permission.set(false)
  await c.markRead('a', 'done')
  assert.equal(tab().canMarkRead, undefined)
  permission.set(true)
  ready.set(false)
  await c.markRead('a', 'done')
  assert.equal(tab().unread, 'done')
  ready.set(true)
  await flush()
  assert.equal(tab().canMarkRead, true)
  status.set(new Map())
  await flush()
  assert.equal(permission.listenerCount(), 0)
  status.set(readings)
  await flush()
  c.dispose()
  await c.markRead('a', 'done')
  for (const feed of [status, permission, ready]) assert.equal(feed.listenerCount(), 0)
})

test('task reads recheck group and activity, deduplicate writes and wait for the host projection', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  const row = patch => new Map([['a', { completionUnread: true, ...patch }]])
  const calls = []
  const first = Promise.withResolvers()
  const status = Object.assign(store(row()), {
    readingReady: store(true),
    async mark(id, unread) {
      assert.equal(this, status)
      calls.push([id, unread])
      if (calls.length === 1) await first.promise
    },
  })
  c.followStatus(status)
  for (const patch of [{ running: true }, { pendingInteraction: { kind: 'approval' } },
    { pendingInteraction: { kind: 'plan-review' } }, { pendingInteraction: { kind: 'question' } },
    { completionUnread: false }, { completionFailed: true }]) {
    status.set(row(patch))
    await c.markRead('a', 'done')
  }
  h.row('child', { id: 'child', parentId: 'a', origin: 'subagent', running: true })
  await c.markRead('a', 'failed')
  assert.deepEqual(calls, [])
  h.row('child', { running: false })
  const pending = Promise.all([c.markRead('a', 'failed'), c.markRead('a', 'failed')])
  assert.deepEqual(calls, [['a', false]])
  first.reject(new Error('offline'))
  await assert.rejects(pending, /offline/)
  const tab = () => c.getSnapshot().tabs[0]
  assert.equal(tab().unread, 'failed')
  await c.markRead('a', 'failed')
  assert.equal(tab().unread, 'failed')
  status.set(new Map())
  await flush()
  assert.equal(tab().unread, undefined)
  assert.equal(c.getSnapshot().activeId, 'b')
  status.set(row())
  const paint = Promise.withResolvers()
  const closing = c.closeAfterPaint('a', () => paint.promise)
  await c.markRead('a', 'done')
  paint.resolve()
  await closing
  assert.deepEqual(calls, [['a', false], ['a', false]])
})

test('a delayed successful turn/end cannot resurrect a panel result marked read after idle', async t => {
  const h = host(true)
  const { targets } = addRefreshTargets(h)
  const events = store({ change: { kind: 'replace', entries: [] } })
  targets.get('a').eventSource = events
  const c = mount(h)
  t.after(() => c.dispose())
  const state = running => new Map([['a', { running, completionUnread: false }]])
  const status = store(state(true))
  c.followStatus(status)
  c.open('a')
  h.ctx.layout.selectPanel('plugins')
  await flush()
  const tab = () => c.getSnapshot().tabs[0]
  const finish = kind => events.set({ change: { kind: 'append', entries: [
    { event: { type: 'turn/end', data: { reason: { kind } } } },
  ] } })
  for (const result of ['completed', 'error']) {
    status.set(state(true))
    await flush()
    status.set(state(false))
    await flush()
    assert.equal(tab().unread, 'done')
    await c.markRead('a', 'done')
    assert.equal(tab().unread, undefined)
    finish(result)
    await flush()
    assert.equal(tab().unread, result === 'error' ? 'failed' : undefined)
  }
  await c.markRead('a', 'failed')
  // A new turn that finishes before the next render still needs a reminder.
  events.set({ change: { kind: 'append', entries: [{ event: { type: 'turn/start' } }] } })
  finish('completed')
  await flush()
  assert.equal(tab().unread, 'done')
})

test('a panel error arriving before idle wins over a shared ordinary unread and survives bulk read', async t => {
  const h = host(true)
  const { targets } = addRefreshTargets(h)
  const events = store({ change: { kind: 'replace', entries: [] } })
  targets.get('a').eventSource = events
  const calls = []
  const status = Object.assign(store(new Map()), {
    readingReady: store(true),
    async mark(...args) { calls.push(args) },
  })
  const c = mount(h)
  t.after(() => c.dispose())
  c.followStatus(status)
  c.open('a')
  h.ctx.layout.selectPanel('plugins')
  await flush()
  // A short run can publish running and its end event in the same microtask.
  status.set(new Map([['a', { running: true, completionUnread: false }]]))
  events.set({ change: { kind: 'append', entries: [
    { event: { type: 'turn/end', data: { reason: { kind: 'error' } } } },
  ] } })
  await flush()
  status.set(new Map([['a', { running: false, completionUnread: true, completionFailed: false }]]))
  await c.markRead('a', 'done')
  assert.deepEqual(calls, [])
  assert.equal(c.getSnapshot().tabs[0].unread, 'failed')
  await c.markRead('a', 'failed')
  assert.deepEqual(calls, [['a', false]])
  status.set(new Map())
  await flush()
  assert.equal(c.getSnapshot().tabs[0].unread, undefined)
})

test('task reads dismiss panel reminders in place and keep a newer turn through late acknowledgements', async t => {
  const h = host(true)
  const { targets } = addRefreshTargets(h)
  const events = store({ change: { kind: 'replace', entries: [] } })
  targets.get('a').eventSource = events
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  h.ctx.layout.selectPanel('plugins')
  const write = Promise.withResolvers()
  const calls = []
  const status = Object.assign(store(new Map()), {
    mark(...args) { calls.push(args); return write.promise },
    readingReady: store(true),
  })
  c.followStatus(status)
  const finish = () => events.set({ change: { kind: 'append', entries: [
    { event: { type: 'turn/end', data: { reason: { kind: 'error' } } } },
  ] } })
  finish()
  status.set(new Map([['a', { completionUnread: true, completionFailed: true }]]))
  const pending = c.markRead('a', 'failed')
  status.set(new Map())
  finish()
  write.resolve()
  await pending
  const tab = () => c.getSnapshot().tabs[0]
  assert.equal(tab().unread, 'failed')
  await c.markRead('a', 'failed')
  assert.equal(tab().unread, undefined)
  assert.deepEqual(calls, [['a', false]])
  assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
  assert.equal(JSON.parse(h.data.get('dsh-tab-bar.window.v1')).panelUnread, undefined)
})

test('legacy read marks survive reload until a newer completion arrives', async t => {
  const h = host(false)
  let c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  h.row('a', { completed: true, updatedAt: 1 })
  await flush()
  const tab = () => c.getSnapshot().tabs[0]
  assert.equal(tab().canMarkRead, true)
  await c.markRead('a', 'done')
  h.row('b', { updatedAt: 1 })
  await flush()
  assert.equal(tab().unread, undefined)
  assert.equal(c.getSnapshot().activeId, 'b')
  assert.equal(JSON.parse(h.data.get('dsh-tab-bar.window.v1')).unread, undefined)
  c.dispose()
  c = mount(h)
  assert.equal(tab().unread, undefined)
  h.row('a', { updatedAt: 2 })
  await flush()
  assert.equal(tab().unread, 'done')
})

for (const modern of [false, true]) {
  test((modern ? 'shared' : 'legacy') + ' task notices report new requests once, including same-kind replacements', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    c.open('b')
    const batches = []
    const stop = c.subscribeTaskRequests(ids => batches.push(ids))
    const state = entries => new Map(entries.map(([id, kind, key]) => {
      const request = { kind, key }
      return [id, modern ? { pendingInteraction: request } : request]
    }))
    const initial = [['a', 'approval', 'old']]
    const table = store(state(initial))
    t.after(modern ? c.followStatus(table) : c.followPendingInteractions(table))
    const publish = async entries => { table.set(state(entries)); await flush() }
    await publish(initial)
    assert.deepEqual(batches, [])

    h.ctx.layout.selectPanel('plugins')
    await flush()
    const pair = [['a', 'approval', 'new'], ['b', 'question', 'new']]
    await publish([...pair, ['c', 'approval', 'closed']])
    assert.deepEqual(batches, [['a', 'b']])
    const before = c.getSnapshot()
    await publish([['a', 'approval', 'replacement'], pair[1]])
    assert.equal(c.getSnapshot(), before)
    assert.deepEqual(batches, [['a', 'b'], ['a']])
    await publish([])
    await publish(pair)
    h.row('a', { title: 'A new title' })
    c.selectPanel(null)
    await flush()
    assert.equal(batches.length, 2)
    await publish([['a', 'plan-review', 'plan']])
    assert.deepEqual(batches.at(-1), ['a'])
    assert.equal(batches.length, 3)
    stop()
    await publish([['a', 'question', 'after-unsubscribe']])
    assert.equal(batches.length, 3)
  })
}

test('returning to a previously seen request retires the displaced notice, even for the same kind', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  const status = store(new Map())
  t.after(c.followStatus(status))
  const changes = []
  t.after(c.subscribeTaskRequests((arrivals, superseded) => changes.push([arrivals, superseded])))
  const publish = async (key, kind = 'question') => {
    status.set(new Map([['a', { pendingInteraction: { key, kind } }]]))
    await flush()
  }
  await publish('q1')
  for (const [key, kind] of [['approval', 'approval'], ['q2', 'question']]) {
    await publish(key, kind)
    await publish('q1')
    await publish('q1')
    assert.equal(c.getSnapshot().tabs[0].pendingInteraction, 'question')
  }
  const arrival = [['a'], []]
  const retired = [[], ['a']]
  assert.deepEqual(changes, [arrival, arrival, retired, arrival, retired])
})

test('background requests follow the latest selection even when the workspace catalog is unavailable', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  const status = store(new Map())
  t.after(c.followStatus(status))
  const batches = []
  t.after(c.subscribeTaskRequests(ids => batches.push(ids)))
  h.wsList.set({ ...h.wsList.getSnapshot(), phase: 'pending', state: 'error' })
  h.open('a')
  const approval = key => ({ pendingInteraction: { kind: 'approval', key } })
  status.set(new Map([['a', approval('foreground')], ['b', approval('background')]]))
  await flush()
  assert.deepEqual(batches, [['b']])
  h.open('b')
  status.set(new Map([['a', approval('replacement')]]))
  await flush()
  h.wsList.set({ ...h.wsList.getSnapshot(), phase: 'ready', state: 'ready' })
  await flush()
  assert.deepEqual(batches, [['b'], ['a']])
})

test('reviewing recorded answers does not cover activity or turn a historical session into a task', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  const status = store(new Map())
  t.after(c.followStatus(status))
  const review = { kind: 'question', key: 'review', review: [] }
  status.set(new Map([
    ['a', { pendingInteraction: review, completionUnread: true }],
    ['b', { pendingInteraction: { ...review, kind: 'plan-review' }, running: true }],
    ['c', { pendingInteraction: review, completionUnread: true, completionFailed: true }],
  ]))
  await flush()
  assert.deepEqual(groupTasks(c.getSnapshot().tabs).pending, [])
  assert.deepEqual(c.getWorkspaceSessions('project').map(row => row.state), ['done', 'running', 'failed'])
})

test('task notices skip restored, historical and replaced status sources and fall back to kind transitions', async t => {
  const h = host(true)
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['a', 'b'] }))
  h.list.set({ ...h.list.getSnapshot(), phase: 'loading' })
  const c = mount(h)
  t.after(() => c.dispose())
  const batches = []
  t.after(c.subscribeTaskRequests(ids => batches.push(ids)))
  const legacy = store(new Map())
  t.after(c.followPendingInteractions(legacy))
  legacy.set(new Map([['a', { kind: 'approval', key: 'restored' }]]))
  h.list.set({ ...h.list.getSnapshot(), phase: 'ready' })
  await flush()
  const status = store(new Map([['a', { pendingInteraction: { kind: 'question', key: 'baseline' } }]]))
  t.after(c.followStatus(status))
  const publish = async pendingInteraction => {
    status.set(new Map([['a', { pendingInteraction }]]))
    await flush()
  }
  await publish({ kind: 'question', key: 'history', review: [] })
  await publish({ kind: 'plan-review', key: 'continued', getSnapshot: () => ({ state: 'continued' }) })
  assert.equal(groupTasks(c.getSnapshot().tabs).pending[0]?.id, 'a')
  await publish({ kind: 'other' })
  assert.deepEqual(batches, [])
  await publish({ kind: 'question' })
  await publish({ kind: 'question' })
  await publish(undefined)
  await publish({ kind: 'question' })
  await publish({ kind: 'approval' })
  assert.deepEqual(batches, [['a'], ['a'], ['a']])
})

test('the shared status publishes pending kinds independently of running and unread', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  h.row('a', { running: true })
  const status = store(new Map())
  const stop = c.followStatus(status)
  const publish = async (pendingInteraction, running) => {
    status.set(new Map([['a', { pendingInteraction, running, completionUnread: true, completionFailed: true }]]))
    await flush()
    return c.getSnapshot().tabs[0]
  }

  // An unknown running baseline falls back to the session catalog.
  const question = await publish({ kind: 'question', key: 'q1' }, undefined)
  assert.equal(question.running, true)
  assert.equal(question.pendingInteraction, 'question')
  assert.equal(question.unread, undefined)
  const snapshot = c.getSnapshot()
  await publish({ kind: 'question', key: 'q2' }, true)
  assert.equal(c.getSnapshot(), snapshot)
  assert.equal((await publish({ kind: 'approval' }, true)).pendingInteraction, 'approval')
  const plan = await publish({ kind: 'plan-review' }, false)
  assert.equal(plan.pendingInteraction, 'plan-review')
  assert.equal(plan.running, false)
  assert.equal(plan.unread, 'failed')
  const cleared = await publish({ kind: 'other' }, false)
  assert.equal(cleared.pendingInteraction, undefined)
  assert.equal(await publish(undefined, false), cleared)
  assert.equal(c.getSnapshot().activeId, 'b')
  stop()
})

test('legacy pending requests update without session-list events or a shared read state', async t => {
  const h = host(false)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  const pending = store(new Map([['a', { kind: 'approval' }]]))
  const stop = c.followPendingInteractions(pending)
  const tab = () => c.getSnapshot().tabs[0]
  assert.equal(tab().pendingInteraction, 'approval')
  h.row('a', { running: true })
  await flush()
  assert.equal(tab().running, true)
  pending.set(new Map([['a', { kind: 'plan-review' }]]))
  await flush()
  assert.equal(tab().pendingInteraction, 'plan-review')
  assert.equal(tab().unread, undefined)
  h.row('a', { running: false, completed: true })
  await flush()
  assert.equal(tab().unread, 'done')
  pending.set(new Map())
  await flush()
  assert.equal(tab().pendingInteraction, undefined)
  assert.equal(tab().unread, 'done')
  pending.set(new Map([['a', { kind: 'question' }]]))
  await flush()
  assert.equal(tab().pendingInteraction, 'question')
  stop()
  await flush()
  assert.equal(pending.listenerCount(), 0)
  assert.equal(tab().pendingInteraction, undefined)
})

test('0.2 projected subagents report activity on the parent tab without publishing a child count', async t => {
  const h = host(true, ['parent', 'other', 'listed-child'])
  h.row('listed-child', { origin: 'subagent', parentId: 'parent', running: true })
  const catalog = subagentCatalog => h.list.set({
    ...h.list.getSnapshot(),
    projectionsBySession: { parent: { values: { subagentCatalog } } },
  })
  catalog([{ id: 'listed-child' }, { id: 'status-only-child' }])
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('parent')
  c.open('other')
  const status = store(new Map())
  t.after(c.followStatus(status))
  const parent = () => c.getSnapshot().tabs[0]
  const publish = async (listed, statusOnly) => {
    status.set(new Map([
      ['parent', { running: false, completionUnread: false, pendingInteraction: { kind: 'approval' } }],
      ['listed-child', { running: listed, completionUnread: false }],
      ['status-only-child', { running: statusOnly, completionUnread: false }],
      ['unrelated-child', { running: true, completionUnread: false }],
    ]))
    await flush()
  }
  await publish(false, false)
  assert.equal(parent().running, false)
  assert.ok(!parent().subagentRunning)
  await publish(false, true)
  assert.equal(parent().running, false)
  assert.equal(parent().subagentRunning, true)
  assert.equal(parent().pendingInteraction, 'approval')
  assert.ok(!c.getSnapshot().tabs[1].subagentRunning)
  const oneRunning = c.getSnapshot()
  await publish(true, true)
  assert.equal(c.getSnapshot(), oneRunning)
  await publish(undefined, false)
  assert.equal(c.getSnapshot(), oneRunning)
  // A child still running outside the parent's catalog no longer gives it activity.
  catalog([])
  await flush()
  assert.ok(!parent().subagentRunning)
  assert.equal(parent().unread, undefined)
})

test('0.1 propagates activity through subagent descendants without marking a parent completion', async t => {
  const h = host(false, ['parent', 'other', 'child', 'grandchild', 'fork', 'fork-child'])
  h.row('child', { origin: 'subagent', parentId: 'parent' })
  h.row('grandchild', { origin: 'subagent', parentId: 'child' })
  h.row('fork', { parentId: 'parent' })
  h.row('fork-child', { origin: 'subagent', parentId: 'fork', running: true })
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('parent')
  c.open('other')
  const parent = () => c.getSnapshot().tabs[0]
  assert.equal(parent().running, false)
  assert.ok(!parent().subagentRunning)
  h.row('grandchild', { running: true })
  await flush()
  assert.equal(parent().running, false)
  assert.equal(parent().subagentRunning, true)
  h.row('grandchild', { running: false, completed: true })
  await flush()
  assert.ok(!parent().subagentRunning)
  assert.equal(parent().unread, undefined)

  // A real parent run can finish while a descendant still keeps the spinner active.
  h.row('parent', { running: true })
  h.row('child', { running: true })
  await flush()
  assert.equal(parent().running, true)
  h.row('parent', { running: false })
  await flush()
  assert.equal(parent().running, false)
  assert.equal(parent().subagentRunning, true)
  h.row('child', { running: false })
  await flush()
  assert.ok(!parent().subagentRunning)
  assert.equal(parent().unread, 'done')
})

test('reports running changes on an existing background tab and keeps its position', async () => {
  const h = host(true)
  const c = mount(h)
  c.open('a')
  c.open('b')
  await flush()
  assert.equal(c.getSnapshot().tabs[0].running, false)
  const updates = []
  const stop = c.subscribe(() => updates.push(c.getSnapshot()))

  h.row('a', { running: true })
  await flush()
  h.row('a', { running: true, updatedAt: 10 })
  await flush()
  assert.equal(c.getSessionUpdatedAt('a'), 10)
  assert.equal(c.getSessionUpdatedAt('missing'), undefined)
  h.row('a', { running: false })
  await flush()

  assert.deepEqual(updates.map(s => s.tabs[0].running), [true, false])
  for (const snapshot of updates) {
    assert.equal(snapshot.activeId, 'b')
    assert.deepEqual(snapshot.tabs.map(tab => tab.id), ['a', 'b'])
  }
  stop()
  c.dispose()
})

for (const modern of [false, true]) {
  test((modern ? '0.2' : '0.1') + ' quick creation never shows a loading page during paint or delayed host selection', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    const frames = []
    c.subscribe(() => frames.push(c.getSnapshot().showCreationLoadingPage))
    h.ctx.uiWorkspace.openSession = () => h.ctx.layout.selectPanel(null)
    const paint = Promise.withResolvers()
    const rpc = Promise.withResolvers()
    const create = h.ctx.sessions.create
    let calls = 0
    h.ctx.sessions.create = async options => { calls++; await rpc.promise; return create(options) }
    const creation = c.create(undefined, () => paint.promise)
    t.mock.timers.tick(1000)
    assert.equal(calls, 0)
    assert.equal(c.getSnapshot().isCreatingTabSelected, true)
    paint.resolve()
    await flush()
    assert.equal(calls, 1)
    t.mock.timers.tick(199)
    rpc.resolve()
    await creation
    assert.notEqual(c.getSnapshot().foregroundCreation, null)
    t.mock.timers.tick(1000)
    assert.ok(frames.length > 0 && frames.every(visible => visible === false))
  })

  test((modern ? '0.2' : '0.1') + ' keeps the creation foreground until the host selects the returned ID', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    // Accept the navigation now but hold back the main-view selection feed.
    h.ctx.uiWorkspace.openSession = () => h.ctx.layout.selectPanel(null)
    const rpc = Promise.withResolvers()
    const create = h.ctx.sessions.create
    h.ctx.sessions.create = async options => { await rpc.promise; return create(options) }
    const creating = c.create()
    const request = c.getSnapshot().foregroundCreation
    assert.equal(c.getSnapshot().isCreatingTabSelected, true)
    t.mock.timers.tick(199)
    assert.equal(c.getSnapshot().showCreationLoadingPage, false)
    t.mock.timers.tick(1)
    assert.equal(c.getSnapshot().showCreationLoadingPage, true)
    rpc.resolve()
    await creating
    assert.equal(c.getSnapshot().creatingWorkspace, null)
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.equal(c.getSnapshot().foregroundCreation, request)
    assert.equal(c.getSnapshot().showCreationLoadingPage, true)
    assert.equal(c.getSnapshot().isCreatingTabSelected, false)
    if (modern) {
      h.row('new-1', { retainedBy: { mainView: 1 } })
      await flush()
      assert.equal(c.getSnapshot().foregroundCreation, request)
      h.row('a', { retainedBy: {} })
    } else {
      h.list.set({ ...h.list.getSnapshot(), current: 'new-1' })
    }
    await flush()
    assert.equal(c.getSnapshot().foregroundCreation, null)
    assert.equal(c.getSnapshot().showCreationLoadingPage, false)
    assert.equal(c.getSnapshot().activeId, 'new-1')
  })

  test((modern ? '0.2' : '0.1') + ' a newer creation or sidebar navigation takes over during selection confirmation', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    h.ctx.uiWorkspace.openSession = () => h.ctx.layout.selectPanel(null)
    await c.create()
    const first = c.getSnapshot().foregroundCreation
    const paint = Promise.withResolvers()
    const second = c.create(undefined, () => paint.promise)
    const request = c.getSnapshot().foregroundCreation
    assert.notEqual(request, first)
    paint.resolve()
    await second
    assert.equal(c.getSnapshot().creatingWorkspace, null)
    assert.equal(c.getSnapshot().foregroundCreation, request)
    h.open('b')
    assert.equal(c.getSnapshot().foregroundCreation, null)
    await flush()
    assert.equal(c.getSnapshot().activeId, 'b')
    assert.ok(ids(c).includes('new-1') && ids(c).includes('new-2'))
    await c.create()
    assert.equal(typeof c.getSnapshot().foregroundCreation, 'number')
    c.dispose()
    assert.equal(c.getSnapshot().foregroundCreation, null)
  })

  test((modern ? '0.2' : '0.1') + ' clears the foreground creation immediately on sidebar, panel, or tab navigation', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    const sidebar = c.create()
    assert.equal(typeof c.getSnapshot().foregroundCreation, 'number')
    h.open('b')
    assert.equal(c.getSnapshot().foregroundCreation, null)
    assert.equal(c.getSnapshot().isCreatingTabSelected, false)
    assert.equal(c.getSnapshot().creatingWorkspace, 'project')
    await sidebar
    assert.equal(c.getSnapshot().activeId, 'b')
    assert.ok(ids(c).includes('new-1'))

    const panel = c.create()
    c.beginPanelNavigation()
    assert.equal(c.getSnapshot().foregroundCreation, null)
    c.selectPanel('plugins')
    await panel
    assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
    assert.ok(ids(c).includes('new-2'))

    const next = c.create()
    const select = c.openAfterPaint('a', () => Promise.resolve())
    assert.equal(c.getSnapshot().foregroundCreation, null)
    await Promise.all([next, select])
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.ok(ids(c).includes('new-3'))
  })
}

test('a replaced creation cannot show or hide the newer request’s loading page', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const first = Promise.withResolvers()
  h.ctx.sessions.create = () => first.promise
  const older = c.create()
  t.mock.timers.tick(150)
  const second = Promise.withResolvers()
  h.ctx.sessions.create = () => second.promise
  const newer = c.create()
  t.mock.timers.tick(199)
  assert.equal(c.getSnapshot().showCreationLoadingPage, false)
  t.mock.timers.tick(1)
  assert.equal(c.getSnapshot().showCreationLoadingPage, true)
  first.reject(new Error('background failure'))
  await assert.rejects(older, /background failure/)
  assert.equal(c.getSnapshot().showCreationLoadingPage, true)
  second.reject(new Error('foreground failure'))
  await assert.rejects(newer, /foreground failure/)
  assert.equal(c.getSnapshot().showCreationLoadingPage, false)
  t.mock.timers.tick(500)
  assert.equal(c.getSnapshot().showCreationLoadingPage, false)
})

test('background and disposed creations cannot display a loading page', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const interrupt of ['before paint', 'during request', 'visible', 'dispose']) {
    const h = host(true)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    const paint = Promise.withResolvers()
    const rpc = Promise.withResolvers()
    const create = h.ctx.sessions.create
    h.ctx.sessions.create = async options => { await rpc.promise; return create(options) }
    const pending = c.create(undefined, () => paint.promise)
    if (interrupt === 'before paint') h.open('b')
    paint.resolve()
    await flush()
    t.mock.timers.tick(interrupt === 'visible' ? 200 : 100)
    assert.equal(c.getSnapshot().showCreationLoadingPage, interrupt === 'visible')
    if (interrupt === 'dispose') c.dispose()
    else if (interrupt !== 'before paint') h.open('b')
    assert.equal(c.getSnapshot().showCreationLoadingPage, false)
    t.mock.timers.tick(1000)
    rpc.resolve()
    await pending
    assert.equal(c.getSnapshot().showCreationLoadingPage, false)
    if (interrupt !== 'dispose') assert.deepEqual(ids(c), ['a', 'b', 'new-1'])
  }
})

test('creating publishes the workspace before contacting the host and replaces the placeholder with the real tab', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const frames = []
  c.subscribe(() => frames.push(c.getSnapshot()))
  const paint = Promise.withResolvers()
  const pending = c.create(undefined, () => paint.promise)
  assert.equal(frames.at(-1).creatingWorkspace, 'project')
  const request = c.getSnapshot().foregroundCreation
  assert.equal(typeof request, 'number')
  const open = h.ctx.uiWorkspace.openSession
  h.ctx.uiWorkspace.openSession = id => {
    open(id)
    assert.equal(c.getSnapshot().foregroundCreation, request)
  }
  assert.deepEqual(ids(c), ['a'])
  assert.equal(h.createCalls.length, 0)
  paint.resolve()
  await pending
  assert.equal(c.getSnapshot().creatingWorkspace, null)
  assert.equal(c.getSnapshot().foregroundCreation, null)
  assert.deepEqual(ids(c), ['a', 'new-1'])
  assert.ok(frames.every(frame => frame.creatingWorkspace === null || !frame.tabs.some(tab => tab.id === 'new-1')))
  assert.ok(frames.every(frame => frame.foregroundCreation === request || frame.activeId === 'new-1'))
})

test('a failed create leaves the current session available and can be retried', async () => {
  const h = host(true)
  h.open('a')
  const c = mount(h)
  const create = h.ctx.sessions.create
  h.ctx.sessions.create = async () => { throw new Error('offline') }
  await assert.rejects(c.create(), /offline/)
  assert.equal(c.getSnapshot().creatingWorkspace, null)
  assert.equal(c.getSnapshot().foregroundCreation, null)
  assert.equal(c.getSnapshot().activeId, 'a')
  assert.deepEqual(ids(c), ['a'])
  h.ctx.sessions.create = create
  await c.create()
  assert.equal(c.getSnapshot().activeId, 'new-1')
  c.dispose()
})

test('a background creation finishing cannot dismiss a newer foreground creation', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const firstPaint = Promise.withResolvers()
  const secondPaint = Promise.withResolvers()
  const first = c.create(undefined, () => firstPaint.promise)
  const second = c.create(undefined, () => secondPaint.promise)
  const request = c.getSnapshot().foregroundCreation
  firstPaint.resolve()
  await first
  assert.equal(c.getSnapshot().activeId, 'a')
  assert.equal(c.getSnapshot().foregroundCreation, request)
  secondPaint.resolve()
  await second
  assert.equal(c.getSnapshot().foregroundCreation, null)
  assert.equal(c.getSnapshot().activeId, 'new-2')
})

for (const target of ['first', 'second']) {
  test('selects only the foreground placeholder with overlapping creations in workspace ' + target, async t => {
    const h = host(true, ['a', 'b'], [workspace('first', ['a']), workspace('second', ['b'])])
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    h.ctx.uiWorkspace.openSession = () => h.ctx.layout.selectPanel(null)
    const firstPaint = Promise.withResolvers()
    const secondPaint = Promise.withResolvers()
    const first = c.create('first', () => firstPaint.promise)
    const second = c.create(target, () => secondPaint.promise)
    const request = c.getSnapshot().foregroundCreation
    assert.equal(c.getSnapshot().creatingWorkspace, target)
    assert.equal(c.getSnapshot().isCreatingTabSelected, true)
    secondPaint.resolve()
    await second
    // The host still shows the old content. The real tab now owns selection while
    // the other request still needs its background placeholder, even in the same workspace.
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.equal(c.getSnapshot().foregroundCreation, request)
    assert.equal(c.getSnapshot().creatingWorkspace, 'first')
    assert.equal(c.getSnapshot().isCreatingTabSelected, false)
    firstPaint.resolve()
    await first
    assert.equal(c.getSnapshot().creatingWorkspace, null)
    assert.equal(c.getSnapshot().isCreatingTabSelected, false)
  })
}

test('keeps an ungrouped creation selected while its workspace ID is the empty string', async t => {
  const h = host(true, [], [])
  const c = mount(h)
  t.after(() => c.dispose())
  const paint = Promise.withResolvers()
  const creation = c.create(undefined, () => paint.promise)
  assert.equal(c.getSnapshot().creatingWorkspace, '')
  assert.equal(c.getSnapshot().isCreatingTabSelected, true)
  paint.resolve()
  await creation
  assert.equal(c.getSnapshot().creatingWorkspace, null)
  assert.equal(c.getSnapshot().isCreatingTabSelected, false)
})

test('disposing during creation leaves the host selection and saved tab list intact', async () => {
  const h = host(true)
  h.open('a')
  const c = mount(h)
  const action = c.create()
  c.dispose()
  assert.equal(c.getSnapshot().foregroundCreation, null)
  await action
  const current = h.list.getSnapshot().byId.a
  assert.equal(current.retainedBy.mainView, 1)
  const saved = JSON.parse(h.data.get('dsh-tab-bar.window.v1'))
  assert.deepEqual(saved.ids, ['a'])
})

test('legacy host automatic selection behind the restored empty panel does not reopen a closed tab', async () => {
  const h = host(false)
  h.open('a')
  let c = mount(h)
  c.close('a'); c.dispose()
  c = mount(h)
  h.list.set({ ...h.list.getSnapshot(), current:'a' })
  await flush()
  assert.equal(c.getSnapshot().activeId, null)
  assert.deepEqual(ids(c), [])
  h.open('a')
  await flush()
  assert.equal(c.getSnapshot().activeId,'a')
  c.dispose()
})

function projectWindow(modern) {
  const site = { ...workspace('site', ['api', 'home']), title: '网站重构', path: '/projects/website' }
  const board = { ...workspace('board', ['chart', 'metrics']), title: '数据看板', path: '/projects/dashboard' }
  const h = host(modern, ['api', 'home', 'chart', 'metrics', 'loose'], [site, board])
  h.row('api', { title: '接口联调' })
  h.row('chart', { title: '图表配色' })
  h.row('home', { title: '首页布局' })
  h.row('loose', { cwd: '/separate-checkout' })
  return h
}

for (const firstFeed of ['sessions', 'workspaces']) {
  test('publishes cached tabs already grouped after ' + firstFeed + ' load first', async () => {
    const h = projectWindow(firstFeed === 'sessions')
    const key = 'dsh-tab-bar.window.v1'
    const cached = { ids: ['chart', 'loose', 'api', 'home'], collapsedWorkspaceIds: ['site'] }
    h.data.set(key, JSON.stringify(cached))
    const sessions = h.list.getSnapshot()
    const workspaces = h.wsList.getSnapshot()
    h.list.set({ ...sessions, phase: 'pending', byId: {} })
    h.wsList.set({ ...workspaces, phase: 'pending', items: [] })
    const c = mount(h)
    assert.deepEqual([...c.getSnapshot().restoringTabIds], cached.ids)
    if (firstFeed === 'sessions') h.list.set(sessions)
    else h.wsList.set(workspaces)
    await flush()
    assert.deepEqual([...c.getSnapshot().restoringTabIds], cached.ids)
    assert.deepEqual(JSON.parse(h.data.get(key)), { ...cached, empty: false })

    const displayed = []
    c.subscribe(() => {
      const { restoringTabIds, tabs, collapsedWorkspaceIds } = c.getSnapshot()
      if (!restoringTabIds) displayed.push({ tabs: tabs.map(tab => [tab.id, tab.workspaceId]), collapsedWorkspaceIds })
    })
    if (firstFeed === 'sessions') h.wsList.set(workspaces)
    else h.list.set(sessions)
    await flush()
    assert.deepEqual(displayed, [{
      tabs: [['api', 'site'], ['home', 'site'], ['chart', 'board'], ['loose', '']],
      collapsedWorkspaceIds: ['site'],
    }])
    c.dispose()
  })
}

function cachedNavigation(...panelIds) {
  return { ...store([]), cachedPanelIds: new Set(panelIds) }
}

function navigationWithPanels(...ids) {
  const registry = store(ids)
  const navigation = createNavigationTabs({
    slots: {
      entriesOfSlot: slot => registry.getSnapshot().map(id => ({
        options: slot === 'main' ? { key: id } : { id, label: id },
      })),
      subscribe: (_, notify) => registry.subscribe(notify),
    },
    locale: { subscribe: () => () => {} },
    effect: setup => setup(),
  })
  return { navigation, register: id => registry.set([...registry.getSnapshot(), id]) }
}

test('a missing panel stops delaying later launches but can still register in its original position', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = host(true)
  const key = 'dsh-tab-bar.navigation.v1'
  h.data.set(key, JSON.stringify(['settings', 'missing', 'plugins']))
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['a'] }))
  const { navigation, register } = navigationWithPanels('settings', 'plugins')
  const c = mount(h, navigation)
  t.after(() => c.dispose())
  t.mock.timers.tick(499)
  assert.deepEqual(JSON.parse(h.data.get(key)), ['settings', 'missing', 'plugins'])
  t.mock.timers.tick(1)
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.deepEqual(JSON.parse(h.data.get(key)), ['settings', 'plugins'])
  navigation.move('plugins', 'settings')
  assert.deepEqual(JSON.parse(h.data.get(key)), ['plugins', 'settings'])
  c.dispose()
  for (const source of [navigation, navigationWithPanels('plugins', 'settings').navigation]) {
    const reloaded = mount(h, source)
    assert.equal(reloaded.getSnapshot().restoringTabIds, null)
    reloaded.dispose()
  }
  register('missing')
  await flush()
  assert.deepEqual(navigation.getSnapshot().map(tab => tab.id), ['plugins', 'missing', 'settings'])
  assert.deepEqual(JSON.parse(h.data.get(key)), ['plugins', 'missing', 'settings'])
})

test('reveals cached sessions and panels as soon as the last cached panel registers', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = projectWindow(true)
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['chart'] }))
  const navigation = cachedNavigation('settings', 'plugins')
  const c = mount(h, navigation)
  t.after(() => c.dispose())
  const settings = { id: 'settings', title: 'Settings' }
  const plugins = { id: 'plugins', title: 'Plugins' }
  const reports = []
  c.subscribe(() => {
    if (c.getSnapshot().restoringTabIds === null) reports.push(ids(c))
  })
  navigation.set([settings, { id: 'other', title: 'Other' }])
  t.mock.timers.tick(499)
  await flush()
  assert.deepEqual(c.getSnapshot().restoringTabIds, new Set(['chart']))
  assert.deepEqual(reports, [])
  navigation.set([settings, plugins])
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.deepEqual(reports, [['chart']])
})

test('panels registering first still wait for both session catalogs', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = projectWindow(true)
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['chart'] }))
  const sessions = h.list.getSnapshot()
  const workspaces = h.wsList.getSnapshot()
  h.list.set({ ...sessions, phase: 'pending', byId: {} })
  h.wsList.set({ ...workspaces, phase: 'pending', items: [] })
  const navigation = cachedNavigation('plugins')
  const c = mount(h, navigation)
  t.after(() => c.dispose())
  navigation.set([{ id: 'plugins', title: 'Plugins' }])
  h.wsList.set(workspaces)
  await flush()
  t.mock.timers.tick(1000)
  await flush()
  assert.deepEqual(c.getSnapshot().restoringTabIds, new Set(['chart']))
  h.list.set(sessions)
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.deepEqual(c.getSnapshot().tabs.map(tab => [tab.id, tab.workspaceId]), [['chart', 'board']])
})

test('a missing panel has one 500 ms grace period starting when both catalogs settle', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = projectWindow(true)
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['chart'] }))
  const workspaces = h.wsList.getSnapshot()
  h.wsList.set({ ...workspaces, phase: 'pending', items: [] })
  const navigation = cachedNavigation('settings', 'plugins')
  const c = mount(h, navigation)
  t.after(() => c.dispose())
  t.mock.timers.tick(1000)
  await flush()
  h.wsList.set(workspaces)
  await flush()
  t.mock.timers.tick(400)
  navigation.set([{ id: 'settings', title: 'Settings' }])
  await flush()
  t.mock.timers.tick(99)
  await flush()
  assert.deepEqual(c.getSnapshot().restoringTabIds, new Set(['chart']))
  t.mock.timers.tick(1)
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.deepEqual(ids(c), ['chart'])
  navigation.set([...navigation.getSnapshot(), { id: 'plugins', title: 'Plugins' }])
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
})

for (const panelArrives of [true, false]) {
  test('panel-only cache opens without session catalogs on ' + (panelArrives ? 'registration' : 'timeout'), async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const h = host(true, [])
    h.list.set({ phase: 'pending', byId: {} })
    h.wsList.set({ phase: 'pending', items: [], archivedSessionIds: [] })
    const navigation = cachedNavigation('plugins')
    const c = mount(h, navigation)
    t.after(() => c.dispose())
    t.mock.timers.tick(499)
    await flush()
    assert.deepEqual(c.getSnapshot().restoringTabIds, new Set())
    if (panelArrives) navigation.set([{ id: 'plugins', title: 'Plugins' }])
    else t.mock.timers.tick(1)
    await flush()
    assert.equal(c.getSnapshot().restoringTabIds, null)
  })
}

test('registered pages remain usable when the host never delivers the session catalog', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = projectWindow(true)
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['chart'] }))
  const sessions = h.list.getSnapshot()
  h.list.set({ ...sessions, phase: 'pending', byId: {} })
  const navigation = cachedNavigation('plugins')
  navigation.set([{ id: 'plugins', title: 'Plugins' }])
  const c = mount(h, navigation)
  t.after(() => c.dispose())
  assert.deepEqual(c.getSnapshot().restoringPanelIds, new Set(['plugins']))
  t.mock.timers.tick(3000)
  assert.equal(c.getSnapshot().restoringPanelIds, null)
  assert.deepEqual(c.getSnapshot().restoringTabIds, new Set(['chart']))
  h.list.set(sessions)
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.equal(c.getSnapshot().tabs[0].workspaceId, 'board')
})

test('disposing while a cached panel is missing disconnects the restore', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const h = host(true, ['a'])
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['a'] }))
  const navigation = cachedNavigation('plugins')
  const c = mount(h, navigation)
  const waiting = c.getSnapshot()
  assert.deepEqual(waiting.restoringTabIds, new Set(['a']))
  c.dispose()
  assert.equal(navigation.listenerCount(), 0)
  navigation.set([{ id: 'plugins', title: 'Plugins' }])
  t.mock.timers.tick(500)
  await flush()
  assert.equal(c.getSnapshot(), waiting)
})

test('keeps new tabs available while restoring and releases cached tabs if workspace loading fails', async () => {
  const h = host(true, ['loose', 'new'], [workspace('project', ['new'])])
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['loose'] }))
  const pending = { ...h.wsList.getSnapshot(), phase: 'pending', state: 'loading' }
  h.wsList.set(pending)
  const c = mount(h)
  h.open('new')
  await flush()
  const loading = c.getSnapshot()
  assert.deepEqual([...loading.restoringTabIds], ['loose'])
  assert.deepEqual(loading.tabs.filter(tab => !loading.restoringTabIds.has(tab.id)).map(tab => tab.id), ['new'])
  c.closeToRight('new', false)
  assert.deepEqual(ids(c), ['new', 'loose'])
  h.wsList.set({ ...pending, state: 'error' })
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.deepEqual(c.getSnapshot().tabs.map(tab => [tab.id, tab.workspaceId]), [['new', 'project'], ['loose', '']])
  h.wsList.set(pending)
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  c.dispose()
})

test('a failed workspace close restores all its tabs, selection and color together', async t => {
  const h = projectWindow(true)
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['api', 'chart', 'home']) c.open(id)
  const before = c.getSnapshot()
  h.ctx.uiWorkspace.openSession = () => { throw new Error('could not navigate') }
  await assert.rejects(c.closeGroupAfterPaint('site', flush), /could not navigate/)
  assert.deepEqual(c.getSnapshot().tabs, before.tabs)
  assert.equal(c.getSnapshot().activeId, before.activeId)
  assert.deepEqual(c.getSnapshot().workspaceColorSlots, before.workspaceColorSlots)
})

test('closing a workspace preserves cached tabs from that workspace still being restored', async t => {
  const h = host(false, ['cached', 'fresh'])
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['cached'] }))
  const ready = h.list.getSnapshot()
  h.list.set({ ...ready, phase: 'pending', byId: { fresh: ready.byId.fresh } })
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('fresh')
  assert.deepEqual(c.getSnapshot().restoringTabIds, new Set(['cached']))
  await c.closeGroupAfterPaint('project', flush)
  assert.equal(c.getSnapshot().activeId, null)
  h.list.set(ready)
  await flush()
  assert.deepEqual(ids(c), ['cached'])
})

test('closing active tabs during restore focuses only visible neighbors and preserves unloaded sessions', async t => {
  const h = host(false, ['cached', 'fresh', 'other'], [
    workspace('project', ['cached', 'fresh']), workspace('second', ['other']),
  ])
  const key = 'dsh-tab-bar.window.v1'
  h.data.set(key, JSON.stringify({ ids: ['cached'] }))
  const ready = h.list.getSnapshot()
  h.list.set({ ...ready, phase: 'pending', byId: { fresh: ready.byId.fresh, other: ready.byId.other } })
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('other')
  c.open('fresh')
  const openSession = t.mock.method(h.ctx.uiWorkspace, 'openSession')
  assert.deepEqual(ids(c), ['cached', 'fresh', 'other'])
  assert.deepEqual(c.getSnapshot().restoringTabIds, new Set(['cached']))

  c.close('fresh')
  assert.equal(c.getSnapshot().activeId, 'other')
  assert.deepEqual(openSession.mock.calls.map(call => call.arguments), [['other']])
  c.close('other')
  assert.equal(c.getSnapshot().activeId, null)
  assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
  assert.equal(openSession.mock.callCount(), 1)
  assert.deepEqual(JSON.parse(h.data.get(key)).ids, ['cached'])

  h.list.set(ready)
  await flush()
  assert.equal(c.getSnapshot().restoringTabIds, null)
  assert.deepEqual(ids(c), ['cached'])
  assert.equal(c.getSnapshot().activeId, null)
})

for (const modern of [false, true]) {
  const version = modern ? '0.2' : '0.1'

  test(version + ' groups interleaved sessions and creates in the host’s current workspace before recent activity', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    for (const id of ['api', 'chart', 'home', 'api']) c.open(id)
    const initial = c.getSnapshot()
    assert.deepEqual(initial.tabs.map(t => [t.title, t.workspaceId]), [
      ['接口联调', 'site'], ['首页布局', 'site'], ['图表配色', 'board'],
    ])

    h.row('home', { updatedAt: 100 })
    c.open('chart')
    await c.create()
    assert.deepEqual(ids(c), ['api', 'home', 'chart', 'new-1'])
    assert.equal(c.getSnapshot().activeId, 'new-1')
    c.open('home')
    await c.create()
    assert.deepEqual(h.createCalls, [{ workspaceId: 'board' }, { workspaceId: 'site' }])
    assert.deepEqual(ids(c), ['api', 'home', 'new-2', 'chart', 'new-1'])
    assert.equal(c.getSnapshot().tabs.find(tab => tab.id === 'new-2').workspaceId, 'site')
    c.dispose()
  })

  test(version + ' starting from an ungrouped session does not inherit its working directory', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    c.open('api')
    c.open('chart')
    h.open('home')
    await flush()
    h.open('metrics')
    await flush()
    assert.deepEqual(ids(c), ['api', 'home', 'chart', 'metrics'])
    assert.equal(c.getSnapshot().activeId, 'metrics')
    h.open('loose')
    await flush()
    assert.deepEqual(ids(c), ['api', 'home', 'chart', 'metrics', 'loose'])
    h.row('home', { updatedAt: 18 })
    await c.create()
    assert.deepEqual(h.createCalls, [{ workspaceId: 'site' }])
    assert.deepEqual(ids(c), ['api', 'home', 'new-1', 'chart', 'metrics', 'loose'])
    c.dispose()
  })

  test(version + ' restores tabs after restart and lets the host select a different session', async t => {
    const first = projectWindow(modern)
    const previous = mount(first)
    for (const id of ['api', 'chart', 'home']) previous.open(id)
    previous.move('home', 0)
    previous.toggleGroup('board')
    previous.dispose()

    // Only local storage survives the restart. DSH restores its selection separately.
    const next = projectWindow(modern)
    for (const [key, value] of first.data) next.data.set(key, value)
    const restored = mount(next)
    t.after(() => restored.dispose())
    assert.deepEqual(ids(restored), ['home', 'api', 'chart'])
    assert.deepEqual(restored.getSnapshot().collapsedWorkspaceIds, ['board'])
    assert.equal(restored.getSnapshot().activeId, null)
    next.open('api')
    await flush()
    assert.equal(restored.getSnapshot().activeId, 'api')
    assert.deepEqual(ids(restored), ['home', 'api', 'chart'])
  })

  test(version + ' restores all tabs from a formerly filtered window and keeps a valid host selection', () => {
    const h = projectWindow(modern)
    const key = 'dsh-tab-bar.window.v1'
    h.data.set(key, JSON.stringify({ ids: ['api', 'chart', 'loose'], scope: 'site', recent: ['api'] }))
    h.open('chart')
    const c = mount(h)
    assert.equal(c.getSnapshot().activeId, 'chart')
    assert.deepEqual(ids(c), ['api', 'chart', 'loose'])
    assert.equal(Object.hasOwn(JSON.parse(h.data.get(key)), 'scope'), false)
    c.dispose()
  })

  test(version + ' starts fresh and ungrouped without a workspace, then follows late host membership', async () => {
    const h = host(modern, [], [])
    const c = mount(h)
    await c.create()
    assert.deepEqual(h.createCalls, [{}])
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.equal(c.getSnapshot().tabs[0].workspaceId, '')
    const state = h.wsList.getSnapshot()
    h.wsList.set({ ...state, items: [workspace('board')] })
    await flush()
    c.toggleGroup('board')
    h.wsList.set({ ...state, items: [workspace('board', ['new-1'])] })
    await flush()
    assert.equal(c.getSnapshot().tabs[0].workspaceId, 'board')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
    c.dispose()
  })

  test(version + ' creates from the restored empty panel using the live host selection or its recent fallback', async () => {
    const h = projectWindow(modern)
    h.row('home', { updatedAt: 100 })
    let c = mount(h)
    c.open('chart')
    c.close('chart')
    c.dispose()
    c = mount(h)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    await c.create()
    // DSH 0.2 retains its main reference behind the empty panel. DSH 0.1 clears it.
    const target = modern ? 'board' : 'site'
    assert.deepEqual(h.createCalls, [{ workspaceId: target }])
    assert.deepEqual(ids(c), ['new-1'])
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.equal(c.getSnapshot().tabs[0].workspaceId, target)
    c.dispose()
  })

  test(version + ' keeps the empty panel when every tab in an old filtered window has been removed', () => {
    const h = projectWindow(modern)
    const key = 'dsh-tab-bar.window.v1'
    h.data.set(key, JSON.stringify({ ids: ['api', 'gone'], empty: true, scope: 'board' }))
    h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['api'] })
    h.open('chart')
    const c = mount(h)
    assert.deepEqual(ids(c), [])
    assert.equal(c.getSnapshot().activeId, null)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    const saved = JSON.parse(h.data.get(key))
    assert.deepEqual(saved.ids, [])
    assert.equal(saved.empty, true)
    assert.equal(Object.hasOwn(saved, 'scope'), false)
    c.dispose()
  })

  test(version + ' preserves an intentionally empty panel with an unselected background tab', () => {
    const h = projectWindow(modern)
    h.data.set('dsh-tab-bar.window.v1', JSON.stringify({ ids: ['home'], empty: true }))
    h.open('chart')
    const c = mount(h)
    assert.deepEqual(ids(c), ['home'])
    assert.equal(c.getSnapshot().activeId, null)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    c.dispose()
  })

  test(version + ' keeps a collapsed active group through refresh and reveals a sidebar selection', async () => {
    const h = projectWindow(modern)
    let c = mount(h)
    for (const id of ['loose', 'api', 'home']) c.open(id)
    const allTabs = ['api', 'home', 'loose']
    c.toggleGroup('missing')
    c.toggleGroup('site')
    c.toggleGroup('')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
    assert.deepEqual(ids(c), allTabs)
    assert.equal(c.getSnapshot().activeId, 'home')
    h.row('home', { running: true })
    await flush()
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
    c.dispose()

    c = mount(h)
    assert.equal(c.getSnapshot().activeId, 'home')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
    h.open('api')
    await flush()
    assert.deepEqual(ids(c), allTabs)
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
    c.toggleGroup('site')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
    h.open('home')
    await flush()
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
    assert.equal(c.getSnapshot().activeId, 'home')
    h.open('loose')
    await flush()
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
    assert.deepEqual(ids(c), allTabs)
    c.dispose()
  })

  test(version + ' reorders only the target workspace and closes to the same group first', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    for (const id of ['loose', 'chart', 'api', 'metrics', 'home']) c.open(id)
    c.toggleGroup('site')
    c.move('chart', 3)
    assert.deepEqual(ids(c), ['api', 'home', 'metrics', 'chart', 'loose'])
    c.move('chart', 1)
    c.move('chart', 4)
    c.move('chart', NaN)
    assert.deepEqual(ids(c), ['api', 'home', 'metrics', 'chart', 'loose'])
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
    c.open('chart')
    c.toggleGroup('board')
    c.close('chart')
    assert.equal(c.getSnapshot().activeId, 'metrics')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site', 'board'])

    const ws = h.wsList.getSnapshot()
    h.wsList.set({ ...ws, items: [...ws.items].reverse() })
    await flush()
    assert.deepEqual(ids(c), ['metrics', 'api', 'home', 'loose'])
    c.close('loose')
    c.close('metrics')
    assert.equal(c.getSnapshot().activeId, 'api')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site', 'board'])
    h.open('home')
    await flush()
    assert.equal(c.getSnapshot().activeId, 'home')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['board'])
    c.dispose()
  })

  test(version + ' closes tabs to the right of a tab, across the strip or within its group', () => {
    const h = projectWindow(modern)
    const c = mount(h)
    for (const id of ['api', 'home', 'chart', 'metrics', 'loose']) c.open(id)
    assert.deepEqual(ids(c), ['api', 'home', 'chart', 'metrics', 'loose'])
    c.open('metrics')
    c.closeToRight('api', true)
    assert.deepEqual(ids(c), ['api', 'chart', 'metrics', 'loose'])
    assert.equal(c.getSnapshot().activeId, 'metrics')
    c.closeToRight('loose', false)
    c.closeToRight('loose', true)
    c.closeToRight('unknown', false)
    assert.deepEqual(ids(c), ['api', 'chart', 'metrics', 'loose'])

    c.toggleGroup('board')
    c.closeToRight('api', false)
    assert.deepEqual(ids(c), ['api'])
    assert.equal(c.getSnapshot().activeId, 'api')
    assert.deepEqual(JSON.parse(h.data.get('dsh-tab-bar.window.v1')).ids, ['api'])
    c.dispose()
  })

  test(version + ' closing the last tab in a group skips collapsed groups in either direction', () => {
    const h = host(modern, ['a', 'b', 'c'], [workspace('A', ['a']), workspace('B', ['b']), workspace('C', ['c'])])
    const c = mount(h)
    for (const id of ['b', 'c', 'a']) c.open(id)
    c.toggleGroup('B')
    c.close('a')
    assert.equal(c.getSnapshot().activeId, 'c')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['B'])
    c.open('a')
    c.open('c')
    c.close('c')
    assert.equal(c.getSnapshot().activeId, 'a')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['B'])
    c.dispose()
  })

}

for (const modern of [false, true]) {
  const version = modern ? '0.2' : '0.1'

  test(version + ' uses workspace creation time without cataloged members and keeps host order for ties', async () => {
    const h = host(modern, ['a', 'loose'], [workspace('first', ['not-in-list']), workspace('second'), workspace('third', ['a'])])
    const c = mount(h)
    c.open('loose')
    await c.create()
    assert.deepEqual(h.createCalls, [{ workspaceId: 'first' }])
    h.row('a', { updatedAt: Date.parse('2026-02-01') })
    c.open('loose')
    await c.create()
    assert.deepEqual(h.createCalls[1], { workspaceId: 'third' })
    c.dispose()
  })

  for (const feed of ['sessions', 'workspaces']) {
    test(version + ' ignores the recent fallback while ' + feed + ' are pending but honors known current membership', async () => {
      const h = projectWindow(modern)
      const c = mount(h)
      c.open('loose')
      h.row('chart', { updatedAt: 9000 })
      const store = feed === 'sessions' ? h.list : h.wsList
      store.set({ ...store.getSnapshot(), phase: 'pending' })
      await c.create()
      assert.deepEqual(h.createCalls, [{}])
      assert.equal(c.getSnapshot().tabs.find(t => t.id === 'new-1').workspaceId, '')
      c.open('api')
      await c.create()
      assert.deepEqual(h.createCalls[1], { workspaceId: 'site' })
      c.dispose()
    })
  }

  test(version + ' keeps both IDs in click order when the second click finishes first', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    const gates = []
    const create = h.ctx.sessions.create
    h.ctx.sessions.create = async options => {
      const gate = Promise.withResolvers()
      gates.push(gate)
      await gate.promise
      return create(options)
    }
    c.open('chart')
    c.toggleGroup('board')
    const first = c.create()
    const firstRequest = c.getSnapshot().foregroundCreation
    const second = c.create()
    assert.equal(typeof firstRequest, 'number')
    assert.notEqual(c.getSnapshot().foregroundCreation, firstRequest)
    assert.equal(gates.length, 2)
    assert.equal(c.getSnapshot().activeId, 'chart')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['board'])
    gates[1].resolve()
    await second
    assert.equal(c.getSnapshot().foregroundCreation, null)
    assert.equal(c.getSnapshot().creatingWorkspace, 'board')
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
    gates[0].resolve()
    await first
    assert.deepEqual(ids(c), ['chart', 'new-2', 'new-1'])
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.deepEqual(h.createCalls, [{ workspaceId: 'board' }, { workspaceId: 'board' }])
    c.dispose()
    const reloaded = mount(h)
    assert.deepEqual(ids(reloaded), ['chart', 'new-2', 'new-1'])
    assert.equal(reloaded.getSnapshot().activeId, 'new-1')
    reloaded.dispose()
  })

  test(version + ' keeps an interrupted creation in the background and respects a collapsed target', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    c.open('chart')
    c.toggleGroup('board')
    const pending = c.create()
    h.open('home')
    await pending
    assert.equal(c.getSnapshot().activeId, 'home')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['board'])
    assert.deepEqual(ids(c), ['home', 'chart', 'new-1'])
    c.dispose()
  })

  test(version + ' groups a created session by actual registry membership when its requested workspace disappeared', async () => {
    const h = projectWindow(modern)
    const c = mount(h)
    c.open('chart')
    const pending = c.create()
    const state = h.wsList.getSnapshot()
    h.wsList.set({ ...state, items: [workspace('site', ['api', 'home', 'new-1'])] })
    await pending
    assert.deepEqual(h.createCalls, [{ workspaceId: 'board' }])
    assert.equal(c.getSnapshot().activeId, 'new-1')
    assert.equal(c.getSnapshot().tabs.find(t => t.id === 'new-1').workspaceId, 'site')
    c.dispose()
  })
}

test('reordering a group survives refresh and closing the active tab chooses its neighbor', () => {
  const h = projectWindow(true)
  let c = mount(h)
  for (const id of ['api', 'chart', 'home', 'metrics', 'api']) c.open(id)
  c.move('home', 0)
  assert.deepEqual(ids(c), ['home', 'api', 'chart', 'metrics'])
  assert.equal(c.getSnapshot().activeId, 'api')
  c.dispose()
  c = mount(h)
  assert.deepEqual(ids(c), ['home', 'api', 'chart', 'metrics'])
  c.close('api')
  assert.equal(c.getSnapshot().activeId, 'home')
  assert.deepEqual(ids(c), ['home', 'chart', 'metrics'])
  c.dispose()
})

test('sidebar pins replace stale window pins without opening, selecting or writing back any session', async t => {
  const h = host(true)
  const key = 'dsh-tab-bar.window.v1'
  h.data.set(key, JSON.stringify({ ids: ['a', 'b'], pinnedIds: ['a'] }))
  const pins = addHostPins(h, ['b', 'c'])
  h.open('a')
  const c = mount(h)
  t.after(() => c.dispose())
  assert.deepEqual(ids(c), ['b', 'a'])
  assert.deepEqual(pinnedIds(c), ['b'])
  assert.equal(JSON.parse(h.data.get(key)).pinnedIds, undefined)
  pins.publish(['c'])
  await flush()
  assert.deepEqual(pinnedIds(c), [])
  assert.equal(c.getSnapshot().activeId, 'a')
  assert.equal(ids(c).includes('c'), false)
  c.open('c')
  assert.deepEqual(pinnedIds(c), ['c'])
  assert.deepEqual(pins.calls, [])
})

test('hosts without session pin actions never create local pins', async t => {
  const h = host(false)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  assert.equal(c.pinAccess('a', true).getSnapshot(), false)
  await c.setPinned('a', true)
  assert.deepEqual(pinnedIds(c), [])
  h.wsList.set({ ...h.wsList.getSnapshot(), pinnedSessionIds: ['a'] })
  await flush()
  assert.equal(c.pinAccess('a', false).getSnapshot(), false)
  await c.setPinned('a', false)
  assert.deepEqual(pinnedIds(c), ['a'])
})

test('pin and unpin respect the current per-session workspace grants', async t => {
  const h = host(true)
  const pins = addHostPins(h)
  const allowPin = store(false)
  const allowUnpin = store(false)
  const access = {
    source(kind, id, action) {
      assert.equal(kind, 'session')
      assert.equal(id, 'a')
      return { 'workspace/pinSession': allowPin, 'workspace/unpinSession': allowUnpin }[action]
    },
  }
  h.ctx.get = name => name === 'remoteAccess' ? access : h.ctx[name]
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const accessToPin = c.pinAccess('a', true)
  assert.equal(accessToPin.getSnapshot(), false)
  await c.setPinned('a', true)
  assert.deepEqual(pins.calls, [])
  allowPin.set(true)
  assert.equal(accessToPin.getSnapshot(), true)
  await c.setPinned('a', true)
  await c.setPinned('a', true)
  await c.setPinned('a', false)
  assert.deepEqual(pinnedIds(c), ['a'])
  allowUnpin.set(true)
  await c.setPinned('a', false)
  assert.deepEqual(pins.calls, [['pin', 'a'], ['unpin', 'a']])
  assert.deepEqual(pinnedIds(c), [])
})

test('failed writes are retryable and duplicate pin requests wait for the host state', async t => {
  const h = host(true)
  const pins = addHostPins(h)
  const gate = Promise.withResolvers()
  const pin = t.mock.method(h.ctx.uiWorkspace, 'pinSession')
  pin.mock.mockImplementationOnce(async () => { throw new Error('offline') })
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  await assert.rejects(c.setPinned('a', true), /offline/)
  assert.deepEqual(pinnedIds(c), [])
  assert.equal(c.getSnapshot().tabs[0].pinPending, undefined)
  pin.mock.mockImplementationOnce(() => gate.promise)
  const first = c.setPinned('a', true)
  const second = c.setPinned('a', true)
  await flush()
  assert.equal(pin.mock.callCount(), 2)
  assert.deepEqual(pinnedIds(c), [])
  assert.equal(c.getSnapshot().tabs[0].pinPending, true)
  pins.publish(['a'])
  await flush()
  assert.deepEqual(pinnedIds(c), ['a'])
  pins.publish([])
  gate.resolve()
  await Promise.all([first, second])
  assert.deepEqual(pinnedIds(c), [])
  assert.equal(c.getSnapshot().tabs[0].pinPending, undefined)
  assert.deepEqual(pins.calls, [])
})

test('a pending tab pin is protected from bulk close without showing a confirmed pin early', async t => {
  const h = host(true)
  const pins = addHostPins(h)
  const gate = Promise.withResolvers()
  h.ctx.uiWorkspace.pinSession = async id => { await gate.promise; pins.publish([id]) }
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c', 'a']) c.open(id)
  const pin = c.setPinned('b', true)
  await c.closeToRightAfterPaint('a', false, flush)
  assert.deepEqual(ids(c), ['a', 'b'])
  assert.deepEqual(pinnedIds(c), [])
  await c.closeGroupAfterPaint('project', flush)
  assert.deepEqual(ids(c), ['b'])
  gate.resolve()
  await pin
  assert.deepEqual(pinnedIds(c), ['b'])
})

test('a pin published before a group close commits keeps the last tab and its selection', async t => {
  const h = host(true)
  const pins = addHostPins(h)
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c']) c.open(id)
  const gate = Promise.withResolvers()
  const close = c.closeGroupAfterPaint('project', () => gate.promise)
  pins.publish(['b'])
  gate.resolve()
  await close
  assert.deepEqual(ids(c), ['b'])
  assert.equal(c.getSnapshot().activeId, 'b')
  assert.equal(h.panel.getSnapshot().activePanelId, null)
  assert.deepEqual(closedIds(c), ['a', 'c'])
})

test('late pins protect a bulk close but never undo an explicit close in the same frame', async t => {
  const h = host(true)
  const pins = addHostPins(h)
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c', 'b']) c.open(id)
  const gate = Promise.withResolvers()
  const single = c.closeAfterPaint('c', () => gate.promise)
  const bulk = c.closeToRightAfterPaint('a', true, () => gate.promise)
  pins.publish(['c', 'b'])
  gate.resolve()
  await Promise.all([single, bulk])
  assert.deepEqual(ids(c), ['b', 'a'])
  assert.equal(c.getSnapshot().activeId, 'b')
  assert.deepEqual(closedIds(c), ['c'])
})

test('pins and ordinary tabs reorder within their own sections and survive a reload', async t => {
  const h = host(true, ['a', 'b', 'c', 'd'])
  const pins = addHostPins(h)
  const c = mount(h)
  for (const id of ['a', 'b', 'c', 'd', 'a']) c.open(id)
  await c.setPinned('c', true)
  await c.setPinned('d', true)
  assert.deepEqual(ids(c), ['d', 'c', 'a', 'b'])
  c.move('c', 0)
  c.move('b', 2)
  assert.deepEqual(ids(c), ['c', 'd', 'b', 'a'])
  c.move('d', 2)
  c.move('b', 1)
  assert.deepEqual(ids(c), ['c', 'd', 'b', 'a'])
  assert.equal(c.getSnapshot().activeId, 'a')
  c.dispose()

  // A delayed first workspace feed is a baseline, not a series of new pins.
  const ready = h.wsList.getSnapshot()
  h.wsList.set({ ...ready, phase: 'pending', items: [], pinnedSessionIds: [] })
  const restored = mount(h)
  t.after(() => restored.dispose())
  h.wsList.set(ready)
  await flush()
  assert.deepEqual(ids(restored), ['c', 'd', 'b', 'a'])
  assert.deepEqual(pinnedIds(restored), ['c', 'd'])
  await restored.setPinned('d', false)
  assert.deepEqual(pinnedIds(restored), ['c'])
  assert.equal(ids(restored)[0], 'c')
  assert.deepEqual(pins.calls, [['pin', 'c'], ['pin', 'd'], ['unpin', 'd']])
})

test('bulk closes skip pins across workspaces and within a single workspace', async t => {
  const h = projectWindow(true)
  const pins = addHostPins(h)
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['metrics', 'api', 'loose', 'home', 'chart']) c.open(id)
  pins.publish(['chart', 'home'])
  await flush()
  assert.deepEqual(ids(c), ['home', 'api', 'chart', 'metrics', 'loose'])
  await c.closeToRightAfterPaint('home', false, flush)
  assert.deepEqual(ids(c), ['home', 'chart'])
  assert.equal(c.getSnapshot().activeId, 'chart')

  c.open('api')
  assert.deepEqual(ids(c), ['home', 'api', 'chart'])
  await c.closeGroupAfterPaint('site', flush)
  assert.deepEqual(ids(c), ['home', 'chart'])
  assert.equal(c.getSnapshot().activeId, 'home')
  assert.deepEqual(pinnedIds(c), ['home', 'chart'])
  assert.deepEqual(pins.calls, [])
})

test('closing a pinned tab keeps its host pin and reopening from the sidebar reveals its workspace', async t => {
  const h = projectWindow(true)
  const pins = addHostPins(h, ['api'])
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['home', 'api', 'chart']) c.open(id)
  await c.closeAfterPaint('api', flush)
  assert.deepEqual(ids(c), ['home', 'chart'])
  assert.deepEqual(pins.current(), ['api'])
  c.toggleGroup('site')
  assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
  h.open('api')
  await flush()
  assert.deepEqual(ids(c), ['api', 'home', 'chart'])
  assert.deepEqual(pinnedIds(c), ['api'])
  assert.equal(c.getSnapshot().activeId, 'api')
  assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
  assert.deepEqual(pins.calls, [])
})

test('a pending session open commits with the latest sidebar pin', async t => {
  const h = host(true)
  const pins = addHostPins(h, ['b'])
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const gate = Promise.withResolvers()
  const opening = c.openAfterPaint('b', () => gate.promise)
  assert.deepEqual(ids(c), ['b', 'a'])
  assert.deepEqual(pinnedIds(c), ['b'])
  pins.publish([])
  gate.resolve()
  await opening
  assert.equal(c.getSnapshot().activeId, 'b')
  assert.deepEqual(ids(c), ['a', 'b'])
  assert.deepEqual(pinnedIds(c), [])
  assert.deepEqual(pins.calls, [])
})

test('a fork from a pinned tab leads the unpinned section', t => {
  const h = host(true, ['a', 'b', 'c', 'fork'])
  const pins = addHostPins(h, ['a'])
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c']) c.open(id)
  c.open('fork', 'a')
  assert.deepEqual(ids(c), ['a', 'fork', 'b', 'c'])
  assert.deepEqual(pinnedIds(c), ['a'])
  assert.deepEqual(pins.calls, [])
})

test('moving a blank to a new identity never moves its host pin', async t => {
  const h = projectWindow(true)
  const pins = addHostPins(h, ['api'])
  addDraftInputs(h)
  h.row('api', { blank: true })
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('chart')
  c.open('api')
  await c.moveBlank('api', 'board')
  assert.deepEqual(ids(c), ['new-1', 'chart'])
  assert.deepEqual(pinnedIds(c), [])
  assert.deepEqual(closedIds(c), [])
  assert.deepEqual(pins.current(), ['api'])
  assert.deepEqual(pins.calls, [])
})

for (const modern of [false, true]) {
  const version = modern ? '0.2' : '0.1'
  test(version + ' opening a session from the empty panel can be retried after navigation fails', async t => {
    const h = host(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    c.open('a')
    await c.closeAfterPaint('a', flush)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    h.ctx.uiWorkspace.openSession = () => { throw new Error('offline') }
    await assert.rejects(c.openAfterPaint('b', flush), /offline/)
    assert.deepEqual(ids(c), [])
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    h.ctx.uiWorkspace.openSession = h.open
    await c.openAfterPaint('b', flush)
    assert.deepEqual(ids(c), ['b'])
    assert.equal(c.getSnapshot().activeId, 'b')
    assert.equal(h.panel.getSnapshot().activePanelId, null)
  })

  test(version + ' the empty page can reopen an older single close and leave the others intact', async t => {
    const h = projectWindow(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    for (const id of ['api', 'chart', 'home']) c.open(id)
    c.close('api')
    c.close('chart')
    await c.closeAfterPaint('home', flush)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    assert.deepEqual(closedIds(c), ['home', 'chart', 'api'])
    assert.equal(c.getSnapshot().lastClosedBatch, null)
    await c.restoreClosedAfterPaint('chart', flush)
    assert.deepEqual(ids(c), ['chart'])
    assert.equal(c.getSnapshot().activeId, 'chart')
    assert.equal(h.panel.getSnapshot().activePanelId, null)
    assert.deepEqual(closedIds(c), ['home', 'api'])
    // Once the empty page has gone, a stale second click cannot change the selection.
    await c.restoreClosedAfterPaint('home', assert.fail)
    assert.deepEqual(ids(c), ['chart'])
    assert.equal(c.getSnapshot().activeId, 'chart')
    await c.closeAfterPaint('chart', flush)
    assert.deepEqual(closedIds(c), ['chart', 'home', 'api'])
  })

  test(version + ' closing the last pinned tab keeps the preceding group restore available', async t => {
    const h = host(modern)
    const pins = addHostPins(h, ['a'])
    const c = mount(h)
    t.after(() => c.dispose())
    for (const id of ['a', 'b', 'c']) c.open(id)
    await c.closeGroupAfterPaint('project', flush)
    assert.deepEqual(ids(c), ['a'])
    await c.closeAfterPaint('a', flush)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    assert.deepEqual(closedIds(c), ['a', 'b', 'c'])
    assert.equal(c.getSnapshot().lastClosedBatch.size, 2)
    await c.restoreClosedAfterPaint(c.getSnapshot().lastClosedBatch.id, flush)
    assert.deepEqual(ids(c), ['b', 'c'])
    assert.equal(c.getSnapshot().activeId, 'b')
    assert.deepEqual(closedIds(c), ['a'])
    assert.deepEqual(pins.current(), ['a'])
  })

  test(version + ' the empty page retries a failed group restore in visual order with one host selection', async t => {
    const h = projectWindow(modern)
    const c = mount(h)
    t.after(() => c.dispose())
    for (const id of ['chart', 'home', 'api']) c.open(id)
    const gate = Promise.withResolvers()
    const first = c.closeAfterPaint('chart', () => gate.promise)
    const group = c.closeGroupAfterPaint('site', () => gate.promise)
    assert.deepEqual(closedIds(c), [])
    gate.resolve()
    await Promise.all([first, group])
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    assert.deepEqual(closedIds(c), ['home', 'api', 'chart'])
    const batch = c.getSnapshot().lastClosedBatch
    assert.equal(batch.size, 2)
    h.ctx.uiWorkspace.openSession = () => { throw new Error('offline') }
    await assert.rejects(c.restoreClosedAfterPaint(batch.id, flush), /offline/)
    assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
    assert.deepEqual(ids(c), [])
    assert.deepEqual(closedIds(c), ['home', 'api', 'chart'])
    assert.deepEqual(c.getSnapshot().lastClosedBatch, batch)
    const open = t.mock.method(h.ctx.uiWorkspace, 'openSession', h.open)
    await c.restoreClosedAfterPaint(batch.id, flush)
    assert.deepEqual(open.mock.calls.map(call => call.arguments), [['home']])
    assert.deepEqual(ids(c), ['home', 'api'])
    assert.equal(c.getSnapshot().activeId, 'home')
    assert.deepEqual(closedIds(c), ['chart'])
    assert.equal(c.getSnapshot().lastClosedBatch, null)
  })
}

test('an expired batch click never reopens the surviving single tab or the preceding batch', async t => {
  const h = host(true, ['a', 'b', 'c', 'd'])
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b']) c.open(id)
  await c.closeGroupAfterPaint('project', flush)
  const older = c.getSnapshot().lastClosedBatch
  for (const id of ['c', 'd']) c.open(id)
  await c.closeGroupAfterPaint('project', flush)
  const newer = c.getSnapshot().lastClosedBatch
  assert.notEqual(newer.id, older.id)
  h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['d'] })
  await c.restoreClosedAfterPaint(newer.id, assert.fail)
  assert.deepEqual(ids(c), [])
  assert.deepEqual(closedIds(c), ['c', 'a', 'b'])
  assert.deepEqual(c.getSnapshot().lastClosedBatch, older)
  await c.restoreClosedAfterPaint(older.id, flush)
  assert.deepEqual(ids(c), ['a', 'b'])
  assert.deepEqual(closedIds(c), ['c'])
})

test('the batch action counts and restores only entries within the twenty-tab history limit', async t => {
  const batch = Array.from({ length: 21 }, (_, i) => 's' + i)
  const h = host(true, ['pin', ...batch])
  addHostPins(h, ['pin'])
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['pin', ...batch]) c.open(id)
  await c.closeGroupAfterPaint('project', flush)
  await c.closeAfterPaint('pin', flush)
  assert.equal(c.getSnapshot().lastClosedBatch.size, 19)
  await c.restoreClosedAfterPaint(c.getSnapshot().lastClosedBatch.id, flush)
  assert.deepEqual(ids(c), batch.slice(0, 19))
  assert.deepEqual(closedIds(c), ['pin'])
})

test('empty-page entries use the live title, workspace and sidebar pin without writing back', async t => {
  const h = projectWindow(true)
  const pins = addHostPins(h, ['api'])
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('api')
  await c.closeAfterPaint('api', flush)
  assert.deepEqual(pins.current(), ['api'])
  h.row('api', { title: 'Renamed' })
  await flush()
  const [row] = c.getSnapshot().recentlyClosed
  assert.deepEqual([row.id, row.title, row.workspaceId, row.pinned], ['api', 'Renamed', 'site', true])
  pins.publish([])
  await flush()
  assert.equal(c.getSnapshot().recentlyClosed[0].pinned, undefined)
  const gate = Promise.withResolvers()
  const restore = c.restoreClosedAfterPaint('api', () => gate.promise)
  pins.publish(['api'])
  gate.resolve()
  await restore
  assert.deepEqual(pinnedIds(c), ['api'])
  assert.deepEqual(pins.calls, [])
  assert.deepEqual(closedIds(c), [])
})

test('sidebar reopens, archived sessions and deleted sessions cannot leave stale empty-page actions', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c']) c.open(id)
  await c.closeGroupAfterPaint('project', flush)
  h.open('c')
  await flush()
  assert.deepEqual(closedIds(c), ['a', 'b'])
  await c.closeAfterPaint('c', flush)
  h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['a'] })
  const list = h.list.getSnapshot()
  const byId = { ...list.byId }
  delete byId.b
  h.list.set({ ...list, byId })
  await flush()
  assert.deepEqual(closedIds(c), ['c'])
  for (const id of ['a', 'b']) await c.restoreClosedAfterPaint(id, assert.fail)
  assert.deepEqual(ids(c), [])
  assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
})

test('a group restore skips sessions archived while the empty page is waiting for paint', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c']) c.open(id)
  await c.closeGroupAfterPaint('project', flush)
  const gate = Promise.withResolvers()
  const restore = c.restoreClosedAfterPaint(c.getSnapshot().lastClosedBatch.id, () => gate.promise)
  h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['a'] })
  gate.resolve()
  await restore
  assert.deepEqual(ids(c), ['b', 'c'])
  assert.equal(c.getSnapshot().activeId, 'b')
  assert.deepEqual(closedIds(c), [])
})

test('leaving the empty page before paint cancels a pending batch without losing its history', async t => {
  const h = host(true)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  c.open('b')
  await c.closeGroupAfterPaint('project', flush)
  const gate = Promise.withResolvers()
  const restore = c.restoreClosedAfterPaint(c.getSnapshot().lastClosedBatch.id, () => gate.promise)
  h.ctx.layout.selectPanel('plugins')
  gate.resolve()
  await restore
  assert.deepEqual(ids(c), [])
  assert.deepEqual(closedIds(c), ['a', 'b'])
  assert.equal(h.panel.getSnapshot().activePanelId, 'plugins')
})

test('the empty page keeps only the latest twenty closes and never persists them across reloads', t => {
  const sessions = Array.from({ length: 22 }, (_, index) => 's' + index)
  const h = host(true, sessions)
  const c = mount(h)
  for (const id of sessions) c.open(id)
  for (const id of sessions) c.close(id)
  assert.equal(h.panel.getSnapshot().activePanelId, EMPTY_PANEL_ID)
  assert.deepEqual(closedIds(c), sessions.slice(-20).reverse())
  c.dispose()
  const reloaded = mount(h)
  t.after(() => reloaded.dispose())
  assert.deepEqual(ids(reloaded), [])
  assert.deepEqual(closedIds(reloaded), [])
  assert.equal(reloaded.getSnapshot().lastClosedBatch, null)
})

test('a fork opens beside its background source while workspace membership catches up, including after refresh', async () => {
  const h = projectWindow(true)
  let c = mount(h)
  for (const id of ['api', 'home', 'chart']) c.open(id)
  h.row('fork', { id: 'fork', retainedBy: {} })

  c.open('fork', 'api')
  const expected = ['api', 'fork', 'home', 'chart']
  assert.deepEqual(ids(c), expected)
  assert.equal(c.getSnapshot().activeId, 'fork')
  assert.equal(c.getSnapshot().tabs[1].workspaceId, 'site')
  c.dispose()
  c = mount(h)
  assert.deepEqual(ids(c), expected)
  assert.equal(c.getSnapshot().tabs[1].workspaceId, 'site')
  assert.equal(c.getSnapshot().tabs[1].forkSource.id, 'api')

  const state = h.wsList.getSnapshot()
  h.wsList.set({ ...state, items: state.items.map(w => w.workspaceId === 'site'
    ? { ...w, sessionIds: [...w.sessionIds, 'fork'] } : w) })
  await flush()
  assert.deepEqual(ids(c), expected)
  assert.equal(c.getSnapshot().activeId, 'fork')
  c.dispose()
})

test('a fork can return to its closed source, but only on request and without duplicate tabs', async () => {
  const h = host(true, ['a', 'b', 'fork'])
  const c = mount(h)
  c.open('a')
  c.open('b')
  c.close('a')
  c.open('fork', 'a')
  assert.deepEqual(ids(c), ['b', 'fork'])
  assert.equal(c.getSnapshot().activeId, 'fork')
  assert.deepEqual(c.getSnapshot().tabs[1].forkSource, { id: 'a', title: 'A' })
  await c.openAfterPaint('a', flush, 'fork')
  assert.deepEqual(ids(c), ['b', 'fork', 'a'])
  assert.equal(c.getSnapshot().activeId, 'a')
  assert.deepEqual(closedIds(c), [])
  c.open('fork')
  await c.openAfterPaint('a', flush, 'fork')
  assert.deepEqual(ids(c), ['b', 'fork', 'a'])
  c.dispose()
})

test('only ordinary forks show a live parent, and stale return actions cannot reopen it', async t => {
  const h = host(true, ['a', 'fork', 'side', 'subagent', 'rewind', 'self'])
  h.row('fork', { parentId: 'a' })
  h.row('self', { parentId: 'self' })
  for (const origin of ['side', 'subagent', 'rewind']) h.row(origin, { parentId: 'a', origin })
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['side', 'subagent', 'rewind', 'self', 'fork']) c.open(id)
  const sources = () => c.getSnapshot().tabs.filter(tab => tab.forkSource).map(tab => [tab.id, tab.forkSource])
  assert.deepEqual(sources(), [['fork', { id: 'a', title: 'A' }]])
  h.row('a', { title: 'New title' })
  await flush()
  assert.equal(sources()[0][1].title, 'New title')
  const work = h.wsList.getSnapshot()
  await assert.rejects(c.openAfterPaint('a', async () => {
    h.wsList.set({ ...work, archivedSessionIds: ['a'] })
  }, 'fork'))
  assert.equal(c.getSnapshot().activeId, 'fork')
  assert.deepEqual(sources(), [])
  assert.ok(!ids(c).includes('a'))
  h.wsList.set(work)
  await flush()
  assert.equal(sources().length, 1)
  const { a, ...remaining } = h.list.getSnapshot().byId
  h.list.set({ ...h.list.getSnapshot(), byId: remaining })
  await assert.rejects(c.openAfterPaint('a', flush, 'fork'))
  assert.deepEqual(sources(), [])
  assert.equal(c.getSnapshot().activeId, 'fork')
})

test('native message forks open next to their source once and respect pins and later manual order', async t => {
  const h = host(true, ['a', 'b', 'c', 'd'])
  const ws = h.ctx.uiWorkspace
  addHostPins(h, ['a', 'b'])
  const result = Promise.resolve('fork')
  let calls = 0
  const callback = () => calls++
  const options = { atSeq: 15 }
  const original = function (source, onCreated, opts) {
    assert.equal(this, ws)
    assert.equal(source, 'a')
    assert.equal(opts, options)
    assert.equal(onCreated, callback)
    h.row('fork', { id: 'fork', retainedBy: {} })
    onCreated('fork')
    return result
  }
  ws.forkSession = original
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c', 'd']) c.open(id)
  const returned = ws.forkSession('a', callback, options)
  assert.equal(returned, result)
  await returned
  await flush()
  assert.equal(calls, 1)
  assert.equal(c.getSnapshot().activeId, 'd')
  assert.deepEqual(ids(c), ['a', 'b', 'c', 'd'])
  h.open('fork')
  await flush()
  assert.deepEqual(ids(c), ['a', 'b', 'fork', 'c', 'd'])
  assert.equal(c.getSnapshot().tabs[2].workspaceId, 'project')
  assert.equal(c.getSnapshot().tabs[2].forkSource.id, 'a')
  c.move('fork', 4)
  h.open('a')
  await flush()
  h.open('fork')
  await flush()
  assert.deepEqual(ids(c), ['a', 'b', 'c', 'd', 'fork'])
  c.dispose()
  assert.equal(ws.forkSession, original)
})

test('opening a sidebar fork from workspace history paints the final position even after an interrupted selection', async t => {
  const h = host(true, ['a', 'b', 'c', 'child'])
  h.ctx.uiWorkspace.forkSession = async () => 'child'
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c']) c.open(id)
  await h.ctx.uiWorkspace.forkSession('a')
  await flush()
  const expected = ['a', 'child', 'b', 'c']
  await c.openAfterPaint('child', async () => {
    assert.deepEqual(ids(c), expected)
    h.open('b')
  })
  assert.deepEqual(ids(c), ['a', 'b', 'c'])
  await c.openAfterPaint('child', async () => {
    assert.deepEqual(ids(c), expected)
  })
  assert.deepEqual(ids(c), expected)
  assert.equal(c.getSnapshot().activeId, 'child')
})

test('a pending fork preview stays behind all pins while its workspace feed catches up', async t => {
  const h = host(true, ['a', 'b', 'c'])
  addHostPins(h, ['a', 'b'])
  h.ctx.uiWorkspace.forkSession = async () => 'child'
  const c = mount(h)
  t.after(() => c.dispose())
  for (const id of ['a', 'b', 'c']) c.open(id)
  h.row('child', { id: 'child', retainedBy: {} })
  await h.ctx.uiWorkspace.forkSession('a')
  await flush()
  const check = () => {
    assert.deepEqual(ids(c), ['a', 'b', 'child', 'c'])
    assert.equal(c.getSnapshot().tabs[2].workspaceId, 'project')
  }
  await c.openAfterPaint('child', async () => check())
  check()
})

test('a successful sidebar fork keeps its source over reload even if neither tab is open', async t => {
  const h = host(true, ['a', 'b', 'child'])
  h.ctx.uiWorkspace.forkSession = async () => 'child'
  let c = mount(h)
  c.open('b')
  await h.ctx.uiWorkspace.forkSession('a')
  await flush()
  assert.deepEqual(ids(c), ['b'])
  c.dispose()
  c = mount(h)
  t.after(() => c.dispose())
  c.open('child')
  assert.deepEqual(c.getSnapshot().tabs[1].forkSource, { id: 'a', title: 'A' })
  assert.deepEqual(ids(c), ['b', 'child'])
})

test('a read-only fork method keeps working and invalid saved links never produce a return action', async t => {
  const h = host(true, ['a', 'b', 'child'])
  const original = async () => 'child'
  Object.defineProperty(h.ctx.uiWorkspace, 'forkSession', { value: original })
  h.data.set('dsh-tab-bar.window.v1', JSON.stringify({
    ids: ['a', 'b', 'child'], forkSources: [null, ['a', 'a'], ['b', 10], ['child', 'missing']],
  }))
  const c = mount(h)
  t.after(() => c.dispose())
  assert.equal(h.ctx.uiWorkspace.forkSession, original)
  assert.ok(c.getSnapshot().tabs.every(tab => !tab.forkSource))
  c.open(await h.ctx.uiWorkspace.forkSession('a'), 'a')
  assert.equal(c.getSnapshot().tabs[1].forkSource.id, 'a')
})

test('an early child selection gains the link on success, never on a failed fork or after disposal', async () => {
  const h = host(true, ['a', 'b', 'child'])
  const ws = h.ctx.uiWorkspace
  let finish
  Object.setPrototypeOf(ws, {
    forkSession(id, created) {
      created('child')
      return new Promise(resolve => { finish = resolve })
    },
  })
  let c = mount(h)
  c.open('a')
  c.open('b')
  const selected = ws.forkSession('a', h.open)
  await flush()
  assert.equal(c.getSnapshot().tabs[2].forkSource, undefined)
  finish('child')
  await selected
  await flush()
  assert.equal(c.getSnapshot().tabs[2].forkSource.id, 'a')
  assert.deepEqual(ids(c), ['a', 'b', 'child'])
  const later = ws.forkSession('b', () => {})
  c.dispose()
  assert.equal(Object.hasOwn(ws, 'forkSession'), false)
  finish('child')
  await later
  ws.forkSession = async () => { throw new Error('fork failed') }
  c = mount(h)
  await assert.rejects(ws.forkSession('b'), /fork failed/)
  assert.equal(c.getSnapshot().tabs[2].forkSource.id, 'a')
  const replacement = ws.forkSession = async () => 'other'
  c.dispose()
  assert.equal(ws.forkSession, replacement)
})

test('workspace names follow the host title and fall back to the path name', async () => {
  const h = projectWindow(true)
  const c = mount(h)
  c.open('api')
  c.open('chart')
  c.open('api')
  const before = h.wsList.getSnapshot()
  h.wsList.set({ ...before, items: before.items.map(w => ({ ...w, title: w.workspaceId === 'site' ? '网站二期' : '' })) })
  await flush()
  const view = c.getSnapshot()
  assert.deepEqual(view.workspaces.find(w => w.id === 'site'), { id: 'site', name: '网站二期', path: '/projects/website' })
  assert.equal(view.workspaces.find(w => w.id === 'board').name, 'dashboard')
  assert.equal(view.tabs[0].title, '接口联调')
  c.dispose()
})

test('a workspace preview lists its history by recency and follows changes outside the open tabs', async () => {
  const history = ['older', 'newer', 'tied', 'draft', 'archived', 'child', 'unloaded']
  const h = host(true, ['active', ...history.slice(0, -1)], [workspace('current', ['active']), workspace('project', history)])
  h.row('older', { updatedAt: 10 })
  h.row('newer', { updatedAt: 20, title: '', displayTitle: 'Recent conversation' })
  h.row('tied', { updatedAt: 20 })
  h.row('draft', { blank: true, title: '' })
  h.row('child', { origin: 'subagent', parentId: 'older' })
  h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['archived'] })
  const c = mount(h)
  c.open('active')
  await flush()
  const seen = []
  const off = c.subscribeWorkspaceSessions(() => seen.push(c.getWorkspaceSessions('project')))
  const initial = c.getWorkspaceSessions('project')
  assert.deepEqual(initial, [
    { id: 'newer', title: 'Recent conversation' }, { id: 'tied', title: 'TIED' }, { id: 'older', title: 'OLDER' },
  ])
  assert.equal(c.getWorkspaceSessions('project'), initial)
  assert.deepEqual(ids(c), ['active'])
  const strip = c.getSnapshot()
  h.row('older', { running: true })
  await flush()
  const running = seen.at(-1)
  assert.notEqual(running, initial)
  assert.equal(running.at(-1).state, 'running')
  h.row('archived', { title: 'Excluded from preview' })
  await flush()
  assert.equal(seen.at(-1), running)
  h.row('older', { title: 'Edited', updatedAt: 30 })
  await flush()
  assert.deepEqual(seen.at(-1)[0], { id: 'older', title: 'Edited', state: 'running' })
  h.wsList.set({ ...h.wsList.getSnapshot(), archivedSessionIds: ['archived', 'older'] })
  await flush()
  assert.deepEqual(seen.at(-1).map(row => row.id), ['newer', 'tied'])
  assert.equal(c.getSnapshot(), strip)
  c.open('draft')
  c.open('active')
  assert.deepEqual(seen.at(-1).at(-1), { id: 'draft', title: '' })
  c.close('draft')
  assert.deepEqual(seen.at(-1).map(row => row.id), ['newer', 'tied'])
  off()
  const count = seen.length
  h.row('newer', { title: 'Updated after dismissal' })
  await flush()
  assert.equal(seen.length, count)
  assert.equal(c.getWorkspaceSessions('project')[0].title, 'Updated after dismissal')
  c.dispose()
})

test('workspace previews follow shared status without opening, retaining or reading closed chats', async t => {
  const h = host(true, ['a', 'b', 'c', 'd', 'e'])
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  h.list.set({ ...h.list.getSnapshot(), projectionsBySession: {
    e: { values: { subagentCatalog: [{ id: 'child' }] } },
  } })
  const status = store(new Map([
    ['a', { running: true }],
    ['b', { pendingInteraction: { kind: 'question' }, running: true }],
    ['c', { completionUnread: true, completionFailed: true }],
    ['d', { completionUnread: true }],
    ['child', { running: true }],
  ]))
  t.after(c.followStatus(status))
  const preview = () => c.getWorkspaceSessions('project')
  assert.deepEqual(preview().map(row => row.state), ['running', 'question', 'failed', 'done', 'subagent'])
  const strip = c.getSnapshot()
  status.set(new Map([...status.getSnapshot(), ['b', { pendingInteraction: { kind: 'approval' } }]]))
  await flush()
  assert.equal(preview()[1].state, 'approval')
  assert.equal(c.getSnapshot(), strip)
  assert.deepEqual([...h.retainCounts.keys()], ['a'])
  assert.deepEqual(ids(c), ['a'])
  h.ctx.layout.selectPanel('plugins')
  await flush()
  status.set(new Map([['a', { running: false, completionUnread: false }]]))
  await flush()
  assert.deepEqual(preview().map(row => row.state), ['done', undefined, undefined, undefined, undefined])
})

test('legacy workspace history reflects pending requests and completion flags', async t => {
  const h = host(false)
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('a')
  const pending = store(new Map([['b', { kind: 'plan-review' }]]))
  t.after(c.followPendingInteractions(pending))
  h.row('c', { completed: true })
  await flush()
  assert.deepEqual(c.getWorkspaceSessions('project').map(row => row.state), [undefined, 'plan-review', 'done'])
})

test('workspace history excludes side conversations but lists their source and ordinary forks', t => {
  const h = host(true, ['source', 'side', 'fork'])
  h.row('side', { parentId: 'source', origin: 'side', blank: false })
  h.row('fork', { parentId: 'source', blank: false })
  const c = mount(h)
  t.after(() => c.dispose())
  c.open('source')
  assert.deepEqual(c.getWorkspaceSessions('project').map(row => row.id), ['source', 'fork'])
})

test('creating from another workspace preview targets that workspace before membership arrives', async () => {
  const h = host(true, ['a', 'b'], [workspace('current', ['a']), workspace('target', ['b'])])
  const c = mount(h)
  c.open('b')
  c.open('a')
  c.toggleGroup('target')
  h.ctx.sessions.create = async options => {
    h.createCalls.push(options)
    h.row('fresh', { id: 'fresh', blank: true, updatedAt: 10 })
    return 'fresh'
  }
  await c.create('target')
  assert.deepEqual(h.createCalls, [{ workspaceId: 'target' }])
  assert.equal(c.getSnapshot().activeId, 'fresh')
  assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, [])
  assert.deepEqual(c.getWorkspaceSessions('target').map(row => row.id), ['fresh', 'b'])
  assert.deepEqual(c.getWorkspaceSessions('current').map(row => row.id), ['a'])
  await assert.rejects(c.create('gone'), /workspace/)
  assert.equal(h.createCalls.length, 1)
  c.dispose()
})

test('a cwd or ordinary fork cannot claim workspace membership; a subagent inherits its parent’s workspace', async () => {
  const h = host(true, ['parent', 'loose', 'fork', 'child'], [workspace('known', ['parent'])])
  h.row('loose', { cwd: '/known' })
  h.row('fork', { parentId: 'parent', cwd: '/known' })
  h.row('child', { parentId: 'parent', origin: 'subagent' })
  const c = mount(h)
  for (const id of ['parent', 'loose', 'fork', 'child']) c.open(id)
  assert.deepEqual(c.getSnapshot().tabs.map(t => [t.id, t.workspaceId]), [
    ['parent', 'known'], ['child', 'known'], ['loose', ''], ['fork', ''],
  ])
  c.open('loose')
  assert.equal(c.getSnapshot().tabs.at(-1).workspaceId, '')
  c.dispose()
})

for (const firstFeed of ['sessions', 'workspaces']) {
  test('a filtered empty panel restores remaining tabs after ' + firstFeed + ' load first', async () => {
    const h = projectWindow(false)
    const key = 'dsh-tab-bar.window.v1'
    h.data.set(key, JSON.stringify({
      ids: ['api', 'archived', 'home', 'loose'], empty: true, scope: '', recent: ['archived', 'home'],
      collapsedWorkspaceIds: ['site'],
    }))
    h.open('chart') // Behind the old empty panel, the host can still retain a closed conversation.
    const sessions = h.list.getSnapshot()
    const workspaces = h.wsList.getSnapshot()
    h.list.set({ phase: 'pending', current: undefined, byId: {} })
    h.wsList.set({ phase: 'pending', items: [], archivedSessionIds: [] })
    let c = mount(h)
    if (firstFeed === 'sessions') h.list.set(sessions)
    else h.wsList.set(workspaces)
    await flush()
    // A second refresh before both feeds resolve must still be able to complete the migration.
    c.dispose()
    c = mount(h)
    if (firstFeed === 'sessions') h.wsList.set(workspaces)
    else h.list.set(sessions)
    await flush()
    assert.deepEqual(ids(c), ['api', 'home', 'loose'])
    assert.equal(c.getSnapshot().activeId, 'home')
    assert.deepEqual(c.getSnapshot().collapsedWorkspaceIds, ['site'])
    assert.equal(Object.hasOwn(JSON.parse(h.data.get(key)), 'scope'), false)
    assert.equal(JSON.parse(h.data.get(key)).empty, false)
    c.dispose()
  })
}

test('a newly created tab stays in its workspace group until the host workspace registry catches up', async () => {
  const h = projectWindow(true)
  let c = mount(h)
  c.open('api')
  c.open('chart')
  h.ctx.sessions.create = async options => {
    assert.deepEqual(options, { workspaceId: 'board' })
    h.row('new-tab', { id: 'new-tab', blank: true, retainedBy: {}, updatedAt: 1 })
    return 'new-tab'
  }
  await c.create()
  c.dispose()
  c = mount(h)
  assert.equal(c.getSnapshot().activeId, 'new-tab')
  assert.deepEqual(ids(c), ['api', 'chart', 'new-tab'])
  const state = h.wsList.getSnapshot()
  h.wsList.set({ ...state, items: state.items.map(w => w.workspaceId === 'board'
    ? { ...w, sessionIds: [...w.sessionIds, 'new-tab'] }
    : w) })
  await flush()
  assert.equal(c.getSnapshot().tabs.at(-1).workspaceId, 'board')
  assert.deepEqual(ids(c), ['api', 'chart', 'new-tab'])
  c.dispose()
})


