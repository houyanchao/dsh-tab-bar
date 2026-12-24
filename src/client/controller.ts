import type { Context } from '@deepseek-ai/cordis'
import type { SessionEventSource } from '@deepseek-ai/dsh-api-session-controller/client'
import type { NavigationTabs } from './navigationTabs.tsx'
import { tabState, type TaskState } from './taskGroups.ts'
import { workspaceOrderWithPending, workspaceSlots } from './workspaceColor.ts'

export const EMPTY_PANEL_ID = 'dsh-tab-bar-empty'
const STORAGE_KEY = 'dsh-tab-bar.window.v1'
const PANEL_RESTORE_WAIT_MS = 500
const PANEL_CATALOG_WAIT_LIMIT_MS = 3000
const CREATION_LOADING_DELAY_MS = 200

export interface WorkspaceSession extends Pick<SessionTab, 'id' | 'title'> {
  readonly state?: TaskState
}

export interface SessionTab {
  readonly id: string
  readonly title: string
  readonly running: boolean
  /** The session itself is idle but a subagent is still running. */
  readonly subagentRunning?: boolean
  readonly pendingInteraction?: 'approval' | 'plan-review' | 'question'
  readonly workspaceId: string
  /** An unread completion or a session the user marked unread. */
  readonly unread?: 'done' | 'failed'
}

interface PendingInteraction {
  readonly kind: string
  readonly key?: string
  /** Newer hosts can also publish a restored or read-only question card. */
  readonly review?: unknown
  getSnapshot?(): { readonly state?: string }
}

/** The subset of the 0.2 `uiSession.sessionStatus` table read here. */
export type SessionStatusSource = Observable<ReadonlyMap<string, {
  readonly running?: boolean
  readonly pendingInteraction?: PendingInteraction
  readonly completionUnread: boolean
  readonly completionFailed?: boolean
}>>

type PendingInteractionSource = Observable<ReadonlyMap<string, PendingInteraction>>
type TaskRequestListener = (arrivals: readonly string[], superseded: readonly string[]) => void

export interface TabWorkspace {
  readonly id: string
  readonly name: string
  readonly path: string
}

export interface TabSnapshot {
  /** Target of the pending creation shown in the strip. An empty string means ungrouped. */
  readonly creatingWorkspace: string | null
  /** The creation that still owns navigation to the new conversation. */
  readonly foregroundCreation: number | null
  /** The foreground creation exceeded the loading-page delay and is still opening. */
  readonly showCreationLoadingPage: boolean
  /** The displayed placeholder belongs to the foreground request, before its real ID exists. */
  readonly isCreatingTabSelected: boolean
  /** Cached sessions waiting for the first grouped display. */
  readonly restoringTabIds: ReadonlySet<string> | null
  readonly restoringPanelIds: ReadonlySet<string> | null
  readonly tabs: readonly SessionTab[]
  readonly activeId: string | null
  /** The session requested from the tab strip before the host switches pages. */
  readonly pendingSelectionId?: string
  /** Destination after closing the last conversation. Null means the empty page. */
  readonly pendingPanelId?: string | null
  /** Keep the strip mounted until the host accepts a close of its final tab. */
  readonly closingLastTab?: true
  readonly refreshableId: string | null
  readonly workspaces: readonly TabWorkspace[]
  /** Window-local colors for open groups and their in-flight creations. */
  readonly workspaceColorSlots: ReadonlyMap<string, number>
  readonly collapsedWorkspaceIds: readonly string[]
}

export interface TabController {
  subscribe(notify: () => void): () => void
  /** New background requests and notices displaced by a previously seen request. */
  subscribeTaskRequests(notify: TaskRequestListener): () => void
  getSnapshot(): TabSnapshot
  subscribeWorkspaceSessions(notify: () => void): () => void
  getWorkspaceSessions(workspaceId: string): readonly WorkspaceSession[]
  getSessionUpdatedAt(id: string): number | undefined
  observePanel(id: string | null): void
  beginPanelNavigation(): AbortSignal
  selectPanel(id: string | null): void
  /** A newly forked session opens immediately after its source tab, if still open. */
  open(id: string, forkedFrom?: string): void
  openAfterPaint(id: string, afterPaint: () => Promise<void>): Promise<void>
  canRefresh(id: string): boolean
  refresh(id: string): Promise<void>
  close(id: string): void
  closeAfterPaint(id: string, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void>
  /** Close the workspace's open tabs, including those hidden by its collapsed header. */
  closeGroupAfterPaint(workspaceId: string, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void>
  /** Close every tab after `id` in strip order, or only those in its own group. */
  closeToRight(id: string, sameGroup: boolean): void
  closeToRightAfterPaint(id: string, sameGroup: boolean, afterPaint: () => Promise<void>): Promise<void>
  move(id: string, toIndex: number): void
  canMoveBlank(id: string, workspaceId?: string): boolean
  moveBlank(id: string, workspaceId: string, beforeLanding?: (targetId: string) => void, beforeId?: string | null): Promise<void>
  toggleGroup(workspaceId: string): void
  create(workspaceId?: string, afterPaint?: () => Promise<void>): Promise<void>
  /** Follow the host's shared read state instead of the locally saved record. */
  followStatus(source: SessionStatusSource): () => void
  followPendingInteractions(source: PendingInteractionSource): () => void
  dispose(): void
}

interface Observable<T> {
  getSnapshot(): T
  subscribe(notify: () => void): () => void
}

interface DraftState {
  draft: string
  phase: string
  queue: readonly unknown[]
  attachmentIds: readonly string[]
  occurrences?: readonly unknown[]
}

interface DraftDocument {
  readonly text: string
  readonly references: readonly unknown[]
  readonly command?: unknown
  readonly quotes?: readonly unknown[]
}

interface DraftInput {
  state: Observable<DraftState>
  // Newer InputShells expose the editor-independent document alongside plain text.
  readonly draftSnapshot?: DraftDocument
  setDraft(draft: string | DraftDocument): void
  addAttachments(ids: readonly string[]): boolean
  removeAttachment(id: string): void
}

interface ScopedSession {
  getSnapshot(): {
    blank: boolean, running: boolean, removed?: boolean,
    awaitingFirstTurn?: boolean, pendingSubmissions?: readonly unknown[]
    openState?: 'cold' | 'loading' | 'open' | 'error'
  }
  subscribe?(notify: () => void): () => void
  // Both supported host generations implement this on their live Session,
  // but do not include it in the public SessionFace.
  resync?(): Promise<void>
}

interface RefreshTarget {
  session: ScopedSession
  input: Observable<DraftState> | undefined
  resync(): Promise<void>
}

interface SessionReference {
  ready: Promise<unknown>
  release(): void
}

interface SessionRow {
  id: string
  title?: string
  updatedAt: number
  displayTitle?: string
  blank?: boolean
  running?: boolean
  completed?: boolean
  parentId?: string
  origin?: string
  retainedBy?: { mainView?: number }
}

interface SessionList {
  state?: 'idle' | 'loading' | 'error'
  phase: string
  current?: string
  byId: Record<string, SessionRow>
  projectionsBySession?: Readonly<Record<string, {
    readonly values: { readonly subagentCatalog?: readonly { readonly id: string }[] }
  }>>
}

interface Workspace {
  workspaceId: string
  title?: string
  path: string
  createdAt: string
  sessionIds: readonly string[]
}

interface WorkspaceList {
  state?: 'idle' | 'loading' | 'error'
  items: readonly Workspace[]
  archivedSessionIds: readonly string[]
  phase?: string
}

// DSH 0.1 exposes the selected id and clear(). In 0.2 the workspace owns
// the main view reference. Both generations navigate via uiWorkspace.openSession.
interface Host {
  sessions: {
    list: Observable<SessionList>
    clear?(): void
    create(options: { workspaceId?: string }): Promise<string>
    retain?(id: string, options: { source: string }): SessionReference
    binding?(id: string): { ctx: Context, session: ScopedSession, eventSource?: SessionEventSource } | undefined
    scope?(id: string): Context | undefined
    sessionOf?(scope: Context): ScopedSession | undefined
  }
  conversation?: {
    input: { for(scope: Context): DraftInput }
    rebindDraftFiles?(id: string, attachments: readonly string[], uploadImages: boolean): void
  }
  workspaces: {
    list: Observable<WorkspaceList>
  }
  uiWorkspace: {
    openSession(id: string): void
  }
  layout: {
    selectPanel(id: string | null): void
    panelInfo?: Observable<{ activePanelId: string | null }>
    // Some hosts expose their current controller at runtime, outside ILayout.
    readonly navigation?: { readonly signal?: AbortSignal }
    beginNavigation(): AbortSignal
  }
}

interface SavedWindow {
  ids: string[]
  empty: boolean
  restoreSelection: boolean
  closedSessionId?: string
  recent: string[]
  collapsedWorkspaceIds: string[]
  pendingOwners: Map<string, string>
  unread: Set<string>
  panelUnread: Map<string, NonNullable<SessionTab['unread']>>
}

function readWindow(): SavedWindow {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    const value: unknown = JSON.parse(saved ?? 'null')
    if (value && typeof value === 'object' && 'ids' in value && Array.isArray(value.ids)) {
      const ids = [...new Set(value.ids.filter((id): id is string => typeof id === 'string' && id !== ''))]
      // A panel can interrupt a close while DSH still remembers the closed session.
      const closedSessionId = ids.length > 0 && 'closedSessionId' in value && typeof value.closedSessionId === 'string'
        && value.closedSessionId !== '' && !ids.includes(value.closedSessionId) ? value.closedSessionId : undefined
      // A previous workspace filter could leave the panel empty while other tabs remained open.
      const restoreSelection = ids.length > 0 && 'scope' in value && typeof value.scope === 'string'
      const recent = 'recent' in value && Array.isArray(value.recent)
        ? [...new Set(value.recent.filter((id): id is string => ids.includes(id)))] : []
      const collapsedWorkspaceIds = 'collapsedWorkspaceIds' in value && Array.isArray(value.collapsedWorkspaceIds)
        ? [...new Set(value.collapsedWorkspaceIds.filter((id): id is string => typeof id === 'string' && id !== ''))] : []
      const pendingOwners = new Map<string, string>()
      if ('pendingOwners' in value && Array.isArray(value.pendingOwners)) {
        for (const entry of value.pendingOwners) {
          if (Array.isArray(entry) && ids.includes(entry[0]) && typeof entry[1] === 'string' && entry[1]) {
            pendingOwners.set(entry[0], entry[1])
          }
        }
      }
      const unread = new Set('unread' in value && Array.isArray(value.unread)
        ? value.unread.filter((id): id is string => ids.includes(id)) : [])
      const panelUnread: SavedWindow['panelUnread'] = new Map()
      if ('panelUnread' in value && Array.isArray(value.panelUnread)) {
        for (const entry of value.panelUnread) {
          if (Array.isArray(entry) && ids.includes(entry[0]) && (entry[1] === 'done' || entry[1] === 'failed')) {
            panelUnread.set(entry[0], entry[1])
          }
        }
      }
      return { ids, empty: 'empty' in value && value.empty === true, restoreSelection, closedSessionId, recent, collapsedWorkspaceIds, pendingOwners, unread, panelUnread }
    }
  } catch { /* Local storage may be unavailable. */ }
  return { ids: [], empty: false, restoreSelection: false, recent: [], collapsedWorkspaceIds: [], pendingOwners: new Map(), unread: new Set(), panelUnread: new Map() }
}

function sessionTitle(row: SessionRow | undefined): string {
  return row?.title?.trim() || (!row?.blank && row?.displayTitle !== row?.id ? row?.displayTitle ?? '' : '')
}

// The 0.1 sidebar follows subagent parent links up to the first ordinary session.
function legacyRunningParents(byId: SessionList['byId']): Set<string> {
  const parents = new Set<string>()
  for (const row of Object.values(byId)) {
    if (!row.running) continue
    let child: SessionRow | undefined = row
    while (child?.origin === 'subagent' && child.parentId && !parents.has(child.parentId)) {
      parents.add(child.parentId)
      child = byId[child.parentId]
    }
  }
  return parents
}

function currentSession(list: SessionList, previous: string | null): string | null {
  if ('current' in list) return list.current ?? null
  // The host acquires the next main reference before releasing its predecessor.
  if (previous && list.byId[previous]?.retainedBy?.mainView) return previous
  return Object.values(list.byId).find(row => row.retainedBy?.mainView)?.id ?? null
}

// Both supported DSH versions prefer direct membership of the main session.
// Their activity fallback is available only once both host catalogs are ready.
function defaultWorkspace(current: string | null, list: SessionList, work: WorkspaceList): string | undefined {
  const currentWorkspace = current && work.items.find(item => item.sessionIds.includes(current))
  if (currentWorkspace) return currentWorkspace.workspaceId
  if (list.phase !== 'ready' || work.phase !== 'ready') return undefined
  let selected: string | undefined
  let selectedTime = -Infinity
  for (const item of work.items) {
    let latest = -Infinity
    for (const id of item.sessionIds) {
      const row = list.byId[id]
      if (row) latest = Math.max(latest, row.updatedAt)
    }
    if (latest === -Infinity) latest = Date.parse(item.createdAt)
    if (selected === undefined || latest > selectedTime) {
      selected = item.workspaceId
      selectedTime = latest
    }
  }
  return selected
}

export function createTabController(ctx: Context, navigation?: Pick<NavigationTabs, 'cachedPanelIds' | 'getSnapshot' | 'subscribe' | 'pruneMissing'>): TabController {
  const host = ctx as unknown as Host
  const { sessions, workspaces, uiWorkspace, layout } = host
  const conversationService = () => ctx.get ? ctx.get('conversation') as Host['conversation'] : host.conversation
  const saved = readWindow()
  let { ids, empty, restoreSelection, recent, collapsedWorkspaceIds } = saved
  const { pendingOwners, panelUnread } = saved
  let coveredWatch: { id: string, source: SessionEventSource, stop(): void } | undefined
  // Hosts without a shared read state: tabs whose run ended while another tab was selected.
  const finishedUnseen = saved.unread
  let statusSource: SessionStatusSource | undefined
  let pendingSource: PendingInteractionSource | undefined
  let requestSource: SessionStatusSource | PendingInteractionSource | undefined
  const requestListeners = new Set<TaskRequestListener>()
  const requestHistory = new Map<string, { current?: { key: string, notified: boolean }, seen: Set<string> }>()
  let hostActive: string | null = null
  let awaitingSelection: { id: string, previous: Set<string | null>, signal: AbortSignal, creation?: number } | undefined
  // A closed session can remain selected behind a panel or an in-flight creation.
  // Observe startup without beginning a navigation that cancels DSH's blank restore.
  const initialPanel = saved.closedSessionId ? layout.panelInfo?.getSnapshot() : undefined
  const initialSignal = saved.closedSessionId ? layout.navigation?.signal : undefined
  const previousReveal = initialSignal?.aborted ? initialSignal : undefined
  let closedOnDeparture: { id: string, neighbor: string | null, startup?: true } | undefined = saved.closedSessionId
    ? { id: saved.closedSessionId, neighbor: recent[0] ?? ids[0] ?? null, startup: true }
    : undefined
  let panelNavigation: AbortSignal | undefined
  // A refresh can report the same selected tab again after its workspace loads.
  let previousGroupSelection = empty ? null : recent[0] ?? null
  let observedPanel: string | null | undefined = empty ? EMPTY_PANEL_ID : undefined
  let revealWorkspaceFor: string | undefined
  let disposed = false
  let queued = false
  // Place each returned ID in click order even when overlapping host calls finish out of order.
  let nextCreation = 0
  const pendingCreations = new Map<number, string>()
  let foreground: { order: number, showLoadingPage: boolean, unsubscribe: () => void } | undefined
  const creationOrder = new Map<string, number>()
  let stored: string | undefined
  const listeners = new Set<() => void>()
  const workspaceSessionListeners = new Set<() => void>()
  const workspaceSessionCache = new Map<string, { revision: number, rows: readonly WorkspaceSession[] }>()
  let catalogRevision = 0
  const references = new Map<string, { release(): void }>()
  const movingBlanks = new Set<string>()
  const refreshes = new Map<string, Promise<void>>()
  let refreshWatch: { id: string, target: RefreshTarget, stop(): void } | undefined
  let sourceItems: readonly Workspace[] | undefined
  const owners = new Map<string, string>()
  const groupOrder = new Map<string, number>()
  let choices: TabWorkspace[] = []
  // Only panels already saved when this controller mounted can delay first display.
  let awaitingPanelIds = navigation?.cachedPanelIds.size ? navigation.cachedPanelIds : null
  let restoringEmptyPanel = false
  let panelTimer: ReturnType<typeof setTimeout> | undefined
  let snapshot: TabSnapshot = {
    creatingWorkspace: null, foregroundCreation: null, showCreationLoadingPage: false, isCreatingTabSelected: false,
    restoringTabIds: ids.length || awaitingPanelIds ? new Set(ids) : null, tabs: [], activeId: null, refreshableId: null,
    restoringPanelIds: awaitingPanelIds,
    workspaces: choices, workspaceColorSlots: new Map(), collapsedWorkspaceIds,
  }

  // Host reconciliation continues against snapshot while the strip displays the user's pending edits.
  let displayed = snapshot
  type TabEdits = {
    closed: Set<string>, backgroundClosed: Set<string>, target?: string | null, openPage: boolean, revision: number,
    remainingPanel?: string,
    unsubscribe?: () => void,
  }
  let edits: TabEdits | undefined

  function creationProjection() {
    const foregroundCreation = foreground?.order ?? null
    const selectedWorkspace = foregroundCreation === null ? undefined : pendingCreations.get(foregroundCreation)
    return {
      creatingWorkspace: selectedWorkspace ?? pendingCreations.values().next().value ?? null,
      foregroundCreation,
      showCreationLoadingPage: foreground?.showLoadingPage ?? false,
      isCreatingTabSelected: selectedWorkspace !== undefined,
    }
  }

  function compareWorkspaceOrder(a: SessionTab, b: SessionTab) {
    return (groupOrder.get(a.workspaceId) ?? choices.length) - (groupOrder.get(b.workspaceId) ?? choices.length)
  }

  function publishCreation(): void {
    snapshot = { ...snapshot, ...creationProjection() }
    publish()
  }

  function publish(): void {
    let next = snapshot
    const pending = [...pendingCreations.values()]
    if (edits && (edits.closed.size || edits.target !== undefined)) {
      const { closed, target, openPage } = edits
      const activeId = target === undefined ? snapshot.activeId : target
      let tabs = closed.size ? snapshot.tabs.filter(tab => !closed.has(tab.id)) : snapshot.tabs
      if (openPage && target && !tabs.some(tab => tab.id === target)) {
        // The workspace history can select a saved session that has no tab yet.
        const list = sessions.list.getSnapshot()
        const row = list.byId[target]
        if (row) {
          const workspaceId = ownerOf(target, list)
          pending.push(workspaceId)
          tabs = [...tabs, { id: target, title: sessionTitle(row), workspaceId, running: !!row.running }].sort(compareWorkspaceOrder)
        }
      }
      next = {
        ...snapshot, activeId: activeId && !closed.has(activeId) ? activeId : null,
        tabs,
        refreshableId: target !== undefined && target !== snapshot.activeId ? null : snapshot.refreshableId,
        ...(openPage && target && { pendingSelectionId: target }),
        ...(target === null && { pendingPanelId: edits.remainingPanel ?? null }),
        ...(!tabs.length && snapshot.tabs.length > 0 && { closingLastTab: true }),
      }
    }
    // Keep a closing group's color until navigation commits, in case the close rolls back.
    const open: string[] = []
    for (const tab of snapshot.tabs) {
      if (tab.workspaceId && !snapshot.restoringTabIds?.has(tab.id)) open.push(tab.workspaceId)
    }
    const order = pending.length ? workspaceOrderWithPending(open, pending, groupOrder.keys()) : open
    const slots = workspaceSlots(displayed.workspaceColorSlots, order)
    if (slots !== next.workspaceColorSlots) next = { ...next, workspaceColorSlots: slots }
    if (!edits) snapshot = next
    if (next === displayed) return
    displayed = next
    for (const notify of listeners) notify()
  }

  function indexWorkspaces(items: readonly Workspace[]): void {
    if (items === sourceItems) return
    sourceItems = items
    owners.clear()
    groupOrder.clear()
    for (const [index, workspace] of items.entries()) {
      groupOrder.set(workspace.workspaceId, index)
      for (const id of workspace.sessionIds) {
        if (!owners.has(id)) owners.set(id, workspace.workspaceId)
      }
    }
    // An owner awaiting its registry entry follows the known groups, before ungrouped tabs.
    groupOrder.set('', items.length + 1)
    const next = items.map(({ workspaceId: id, title, path }) => ({
      id, name: title?.trim() || path.split(/[/\\]/).filter(Boolean).pop() || path, path,
    }))
    if (next.length !== choices.length || next.some((item, index) => {
      const other = choices[index]
      return other?.id !== item.id || other.name !== item.name || other.path !== item.path
    })) choices = next
  }

  function ownerOf(id: string, list: SessionList): string {
    // Only explicit registry members belong to a workspace. A catalog subagent
    // is reached through its parent. An ordinary fork has its own membership.
    let key: string | undefined = id
    let visited: Set<string> | undefined
    while (key) {
      const owner = owners.get(key) ?? pendingOwners.get(key)
      if (owner !== undefined) return owner
      const row: SessionRow | undefined = list.byId[key]
      if (row?.origin !== 'subagent' || visited?.has(key)) break
      visited ??= new Set()
      visited.add(key)
      key = row.parentId
    }
    return ''
  }

  // Read one consistent batch without retaining or loading history for closed chats.
  function sessionActivityReader(list: SessionList) {
    const status = statusSource?.getSnapshot()
    const legacyParents = list.projectionsBySession ? undefined : legacyRunningParents(list.byId)
    const pending = status ? undefined : pendingSource?.getSnapshot()
    return (id: string) => {
      const hostStatus = status?.get(id)
      const running = hostStatus?.running ?? list.byId[id]?.running ?? false
      const subagentRunning = legacyParents?.has(id) ?? list.projectionsBySession?.[id]?.values.subagentCatalog?.some(
        child => status?.get(child.id)?.running ?? list.byId[child.id]?.running,
      )
      const request = hostStatus?.pendingInteraction ?? pending?.get(id)
      // DSH also publishes read-only cards when reviewing historical answers.
      const kind = request?.kind
      const pendingInteraction = kind === 'approval'
        || ((kind === 'plan-review' || kind === 'question') && request?.review === undefined) ? kind : undefined
      return { hostStatus, running, subagentRunning, pendingInteraction, request } as const
    }
  }

  // A question may reappear after being hidden or displaced by a higher
  // priority request. Only remember opaque identities for the open tab's lifetime.
  function recordRequest(id: string, request: PendingInteraction | undefined, canNotify: boolean) {
    let history = requestHistory.get(id)
    if (!request) {
      if (history) history.current = undefined
      return
    }
    if (!history) {
      history = { seen: new Set() }
      requestHistory.set(id, history)
    }
    const key = request.key === undefined ? request.kind : request.kind + ':' + request.key
    const previous = history.current
    if (previous?.key === key) return
    const fresh = !history.seen.has(key)
    if (request.key !== undefined) history.seen.add(key)
    const notified = fresh && canNotify && (request.kind === 'approval' || request.getSnapshot?.().state !== 'continued')
    history.current = { key, notified }
    if (notified) return 'arrived'
    if (previous?.notified) return 'superseded'
  }

  function getWorkspaceSessions(workspaceId: string): readonly WorkspaceSession[] {
    const cached = workspaceSessionCache.get(workspaceId)
    if (cached?.revision === catalogRevision) return cached.rows
    const work = workspaces.list.getSnapshot()
    const workspace = work.items.find(item => item.workspaceId === workspaceId)
    const memberIds = new Set(workspace?.sessionIds)
    if (workspace) {
      for (const [id, pendingOwner] of pendingOwners) {
        if (pendingOwner === workspaceId) memberIds.add(id)
      }
    }
    const list = sessions.list.getSnapshot()
    const { byId } = list
    const archived = new Set(work.archivedSessionIds)
    const open = new Map(snapshot.tabs.map(tab => [tab.id, tab]))
    const members: SessionRow[] = []
    for (const id of memberIds) {
      const row = byId[id]
      if (row && row.origin !== 'subagent' && row.origin !== 'side' && !archived.has(id) && (!row.blank || open.has(id))) {
        members.push(row)
      }
    }
    members.sort((a, b) => b.updatedAt - a.updatedAt)
    const activity = sessionActivityReader(list)
    const rows = members.map(row => {
      const tab = open.get(row.id)
      let state: TaskState | undefined
      if (tab) state = tabState(tab)
      else {
        const facts = activity(row.id)
        const unread = facts.hostStatus?.completionUnread ?? (!statusSource && row.completed)
        state = tabState({ ...facts, unread: unread ? (facts.hostStatus?.completionFailed ? 'failed' : 'done') : undefined })
      }
      return { id: row.id, title: sessionTitle(row), ...(state && { state }) }
    })
    if (cached && rows.length === cached.rows.length && rows.every((row, index) =>
      row.id === cached.rows[index]?.id && row.title === cached.rows[index]?.title && row.state === cached.rows[index]?.state)) {
      cached.revision = catalogRevision
      return cached.rows
    }
    workspaceSessionCache.set(workspaceId, { revision: catalogRevision, rows })
    return rows
  }

  function activePanel(): string | null | undefined {
    return layout.panelInfo ? layout.panelInfo.getSnapshot().activePanelId : observedPanel
  }

  // A tool panel keeps the underlying main-view lease. DSH can acknowledge its
  // result (including failures) without ever showing it. Follow only new turn
  // boundaries on that binding, never history loaded by a refresh or reconnect.
  function watchCoveredSession(id: string | null): void {
    const source = id === null ? undefined : sessions.binding?.(id)?.eventSource
    if (coveredWatch?.id === id && coveredWatch.source === source) return
    coveredWatch?.stop()
    coveredWatch = undefined
    if (id === null || !source) return
    const stop = source.subscribe(() => {
      const { change } = source.getSnapshot()
      if (change.kind !== 'append' || activePanel() == null) return
      for (const { event } of change.entries) {
        if (event.type === 'turn/start') panelUnread.delete(id)
        else if (event.type === 'turn/end') panelUnread.set(id, event.data.reason.kind === 'error' ? 'failed' : 'done')
        else continue
        schedule()
      }
    })
    coveredWatch = { id, source, stop }
  }

  function revealedConversation(panel: string | null | undefined): boolean {
    if (panel != null) return false
    // selectPanel(null) aborts the current signal even when the panel stays null.
    // A background restore replaces the signal and leaves the new one active.
    const signal = layout.navigation?.signal
    return layout.panelInfo?.getSnapshot() !== initialPanel || (signal?.aborted === true && signal !== previousReveal)
  }

  function navigate(id: string | null, keepPage = false, remainingPanel?: string): void {
    const page = keepPage ? activePanel() : null
    restoreSelection = false
    if (id !== null) {
      uiWorkspace.openSession(id)
      if (closedOnDeparture?.id === id) closedOnDeparture = undefined
      observedPanel = null
      empty = false
    } else {
      const nextPanel = remainingPanel ?? page ?? EMPTY_PANEL_ID
      layout.selectPanel(nextPanel)
      observedPanel = nextPanel
      empty = true
      sessions.clear?.()
      return
    }
    if (page && page !== EMPTY_PANEL_ID) {
      layout.selectPanel(page)
      observedPanel = page
    }
  }

  function stopPanelWait(): void {
    awaitingPanelIds = null
    clearTimeout(panelTimer)
    clearTimeout(catalogTimer)
  }

  function releasePanels(): void {
    navigation?.pruneMissing?.()
    stopPanelWait()
    sync()
  }

  function panelsReady(): boolean {
    if (!awaitingPanelIds || !navigation) return true
    const available = new Set<string>(navigation.getSnapshot().map(tab => tab.id))
    if ([...awaitingPanelIds].every(id => available.has(id))) return true
    // An optional sidebar entry can be disabled or uninstalled between launches.
    panelTimer ??= setTimeout(releasePanels, PANEL_RESTORE_WAIT_MS)
    return false
  }

  function sync(): void {
    if (disposed) return
    const list = sessions.list.getSnapshot()
    const work = workspaces.list.getSnapshot()
    const workspaceReady = work.phase === undefined || work.phase === 'ready'
    const ready = list.phase === 'ready' && workspaceReady
    // Show restored tabs after their titles and groups can be resolved, or with
    // the available data if a catalog fails. Reconnects keep the strip visible.
    const catalogsSettled = (list.phase === 'ready' || list.state === 'error')
      && (workspaceReady || work.state === 'error')
    let { restoringTabIds } = snapshot
    if (restoringTabIds && (!restoringTabIds.size || catalogsSettled) && panelsReady()) {
      restoringTabIds = null
      stopPanelWait()
    }
    const navigating = !!foreground || edits?.target !== undefined || panelNavigation?.aborted === false
    // Automatic session restoration preserves the empty page. An explicit
    // selection leaves it, or is already pending in the strip before paint.
    if (restoringEmptyPanel && (navigating || activePanel() !== EMPTY_PANEL_ID)) restoringEmptyPanel = false
    if (restoringEmptyPanel && !awaitingPanelIds) {
      const panel = navigation?.getSnapshot()[0]
      if (panel) {
        restoringEmptyPanel = false
        navigate(null, false, panel.id)
      }
    }
    if (!awaitingPanelIds && !restoringEmptyPanel && stopWatchingPanels) {
      stopWatchingPanels()
      stopWatchingPanels = undefined
    }
    const restoringPanelIds = awaitingPanelIds
    indexWorkspaces(work.items)
    if (workspaceReady && collapsedWorkspaceIds.some(id => !groupOrder.has(id))) {
      collapsedWorkspaceIds = collapsedWorkspaceIds.filter(id => groupOrder.has(id))
    }

    const archived = new Set(work.archivedSessionIds)
    if (list.phase === 'ready') ids = ids.filter(id => list.byId[id] && !archived.has(id))
    const openIds = new Set(ids)
    recent = recent.filter(id => openIds.has(id))
    for (const [id, owner] of pendingOwners) {
      if (owners.has(id) || !openIds.has(id) || (workspaceReady && !choices.some(item => item.id === owner))) {
        pendingOwners.delete(id)
      }
    }
    hostActive = currentSession(list, hostActive)
    let current = hostActive
    if (awaitingSelection) {
      const { id, previous, signal } = awaitingSelection
      if (!signal.aborted && current !== id && previous.has(current) && list.byId[id] && !archived.has(id)) current = id
      else {
        if (foreground && foreground.order === awaitingSelection.creation) {
          foreground.unsubscribe()
          foreground = undefined
        }
        awaitingSelection = undefined
      }
    }
    const panel = activePanel()
    if (closedOnDeparture) {
      const { id, neighbor, startup } = closedOnDeparture
      if (current === id && (panel != null || navigating)) {
        current = neighbor && openIds.has(neighbor) ? neighbor : null
      } else if (startup && !revealedConversation(panel) && (!current || current === id) && (!ready || list.byId[id])) {
        // DSH may restore its selection after both catalogs arrive. Only redirect
        // an actual replay of the closed session, never a newer navigation.
        if (current && ready) {
          closedOnDeparture = undefined
          navigateEditedSession(recent[0] ?? ids[0] ?? null, true)
          sync()
          return
        }
        current = null
      } else closedOnDeparture = undefined
    }
    if (empty && current && panel === null && !restoreSelection) empty = false
    const selected = !empty && current && list.byId[current] && !archived.has(current) ? current : null

    if (restoreSelection && ready) {
      restoreSelection = false
      const next = selected ?? recent[0] ?? ids[0] ?? null
      previousGroupSelection = next
      if (next === null || next !== selected) {
        navigate(next)
        sync()
        return
      }
    }

    if (selected && !restoreSelection) {
      const owner = ownerOf(selected, list)
      if (ready) {
        const changed = selected !== previousGroupSelection
        const ownerArrived = revealWorkspaceFor === selected && owners.has(selected)
        if (changed || ownerArrived) {
          const previousOwner = ownerArrived ? snapshot.tabs.find(tab => tab.id === selected)?.workspaceId : undefined
          if ((changed || owner !== previousOwner) && collapsedWorkspaceIds.includes(owner)) {
            collapsedWorkspaceIds = collapsedWorkspaceIds.filter(id => id !== owner)
          }
        }
        if (changed) revealWorkspaceFor = owners.has(selected) ? undefined : selected
        else if (ownerArrived || revealWorkspaceFor !== selected) revealWorkspaceFor = undefined
        previousGroupSelection = selected
      }
      if (!openIds.has(selected)) {
        ids.push(selected)
        openIds.add(selected)
      }
      if (recent[0] !== selected) recent = [selected, ...recent.filter(id => id !== selected)]
    } else if (ready && empty) {
      previousGroupSelection = null
    }

    if (selected && sessions.retain && !references.has(selected)) {
      const ref = sessions.retain(selected, { source: 'dsh-tab-bar' })
      references.set(selected, ref)
      void ref.ready.catch(() => { /* The host shows the conversation load error. */ })
    }
    for (const [id, ref] of references) {
      if (!openIds.has(id)) {
        references.delete(id)
        ref.release()
      }
    }

    const activity = sessionActivityReader(list)
    // Initial snapshots are baselines, including when a legacy host attaches
    // the shared status service later. Request keys never enter saved tabs.
    const source = statusSource ?? pendingSource
    const arrivals: string[] = []
    const superseded: string[] = []
    const live = list.phase === 'ready' && requestSource === source
    requestSource = source
    for (const id of requestHistory.keys()) if (!openIds.has(id)) requestHistory.delete(id)
    const previousTabs = new Map(snapshot.tabs.map(tab => [tab.id, tab]))
    const covered = panel != null && panel !== EMPTY_PANEL_ID && selected === hostActive ? selected : null
    watchCoveredSession(covered)
    for (const id of panelUnread.keys()) if (!openIds.has(id)) panelUnread.delete(id)
    for (const id of finishedUnseen) if (!openIds.has(id)) finishedUnseen.delete(id)
    const tabs: SessionTab[] = []
    for (const id of ids) {
      const owner = ownerOf(id, list)
      const row = list.byId[id]
      const title = sessionTitle(row)
      const { hostStatus, running, subagentRunning, pendingInteraction, request } = activity(id)
      const previous = previousTabs.get(id)
      // Use the selection from this same host update, even if React is still
      // showing the preceding tab. A panel can cover a selected conversation.
      const background = id !== selected || panel != null || !!foreground
      const canNotify = live && background && !!previous && !snapshot.restoringTabIds?.has(id)
      const change = recordRequest(id, pendingInteraction && request, canNotify)
      if (change === 'arrived') arrivals.push(id)
      if (change === 'superseded') superseded.push(id)
      // The running flag and turn/end can arrive in either order. Keep the
      // reminder across other panels and chats until this chat is actually shown.
      // Once an uncovered chat has a real host reminder, follow its read marks again.
      if ((id === selected && panel === null) || (running && !previous?.running)
        || (id !== covered && hostStatus?.completionUnread)) {
        panelUnread.delete(id)
      } else if (id === covered && row && !running && previous?.running && !panelUnread.has(id)) {
        panelUnread.set(id, hostStatus?.completionFailed ? 'failed' : 'done')
      }
      if (statusSource || running || id === selected) finishedUnseen.delete(id)
      // The 0.1 catalog remembers completions even when both running updates arrive before sync.
      else if (row && (row.completed || previous?.running)) finishedUnseen.add(id)
      let unread: SessionTab['unread']
      if (!running && hostStatus?.completionUnread) unread = hostStatus.completionFailed ? 'failed' : 'done'
      else if (!running && panelUnread.has(id)) unread = panelUnread.get(id)
      else if (finishedUnseen.has(id)) unread = 'done'
      tabs.push({
        id, title, workspaceId: owner, running, ...(!running && subagentRunning && { subagentRunning }),
        ...(unread && { unread }), ...(pendingInteraction && { pendingInteraction }),
      })
    }
    tabs.sort(compareWorkspaceOrder)
    if (!restoreSelection) {
      const state = {
        ids, empty: empty || (!!closedOnDeparture && !ids.length),
        ...(closedOnDeparture && ids.length && { closedSessionId: closedOnDeparture.id }),
        ...(recent.length && { recent }),
        ...(collapsedWorkspaceIds.length && { collapsedWorkspaceIds }),
        ...(pendingOwners.size && { pendingOwners: [...pendingOwners] }),
        ...(finishedUnseen.size && { unread: [...finishedUnseen] }),
        ...(panelUnread.size && { panelUnread: [...panelUnread] }),
      }
      const serialized = JSON.stringify(state)
      if (serialized !== stored) {
        try {
          localStorage.setItem(STORAGE_KEY, serialized)
          stored = serialized
        } catch { /* Keep the in-memory tabs. */ }
      }
    }
    const activeId = selected
    const target = refreshTarget(activeId, list, work, panel)
    watchRefreshTarget(activeId, target)
    const refreshableId = activeId && !refreshes.has(activeId) && refreshAllowed(activeId, target) ? activeId : null
    const sameTabs = tabs.length === snapshot.tabs.length && tabs.every((tab, index) => {
      const previous = snapshot.tabs[index]
      return previous?.id === tab.id && previous.title === tab.title && previous.running === tab.running
        && previous.workspaceId === tab.workspaceId && previous.unread === tab.unread
        && previous.pendingInteraction === tab.pendingInteraction && previous.subagentRunning === tab.subagentRunning
    })
    catalogRevision++
    const creation = creationProjection()
    if (!sameTabs || snapshot.creatingWorkspace !== creation.creatingWorkspace || snapshot.foregroundCreation !== creation.foregroundCreation
      || snapshot.showCreationLoadingPage !== creation.showCreationLoadingPage || snapshot.isCreatingTabSelected !== creation.isCreatingTabSelected
      || snapshot.restoringTabIds !== restoringTabIds || snapshot.restoringPanelIds !== restoringPanelIds
      || snapshot.activeId !== activeId || snapshot.refreshableId !== refreshableId || snapshot.workspaces !== choices
      || snapshot.collapsedWorkspaceIds !== collapsedWorkspaceIds) {
      snapshot = {
        ...creation,
        restoringTabIds, restoringPanelIds, tabs: sameTabs ? snapshot.tabs : tabs, activeId, refreshableId, workspaces: choices,
        collapsedWorkspaceIds, workspaceColorSlots: displayed.workspaceColorSlots,
      }
      publish()
    }
    if (arrivals.length || superseded.length) {
      for (const notify of requestListeners) notify(arrivals, superseded)
    }
    for (const notify of workspaceSessionListeners) notify()
  }

  function schedule(): void {
    if (queued || disposed) return
    queued = true
    queueMicrotask(() => { queued = false; sync() })
  }

  function sessionChanged(): void {
    // Reopening the same session acquires a second main reference before
    // releasing the first. The two changes coalesce by the next microtask.
    if (closedOnDeparture?.startup && (sessions.list.getSnapshot().byId[closedOnDeparture.id]?.retainedBy?.mainView ?? 0) > 1) {
      closedOnDeparture = undefined
    }
    schedule()
  }

  const stops = [sessions.list.subscribe(sessionChanged), workspaces.list.subscribe(schedule)]
  let stopWatchingPanels = awaitingPanelIds ? navigation?.subscribe(schedule) : undefined
  // Some hosts leave the session catalog pending while offline. Registered pages can still open.
  const catalogTimer = awaitingPanelIds && ids.length ? setTimeout(releasePanels, PANEL_CATALOG_WAIT_LIMIT_MS) : undefined
  if (layout.panelInfo) stops.push(layout.panelInfo.subscribe(schedule))
  if (empty && !restoreSelection) {
    // A window with no conversations may still have open navigation tabs.
    const panels = !ids.length ? navigation?.getSnapshot() : undefined
    const panel = panels?.find(tab => tab.id === activePanel()) ?? panels?.[0]
    navigate(null, false, panel?.id)
    restoringEmptyPanel = !ids.length && !panel && !!awaitingPanelIds
  }
  sync()

  function open(id: string, forkedFrom?: string): void {
    if (disposed) return
    navigate(id)
    if (forkedFrom && forkedFrom !== id) {
      const others = ids.filter(other => other !== id)
      const sourceIndex = others.indexOf(forkedFrom)
      if (sourceIndex >= 0) {
        others.splice(sourceIndex + 1, 0, id)
        ids = others
        // The fork is published before its workspace membership feed necessarily arrives.
        const workspace = ownerOf(forkedFrom, sessions.list.getSnapshot())
        if (workspace) pendingOwners.set(id, workspace)
      }
    }
    sync()
  }

  function refreshTarget(id: string | null, list: SessionList, work: WorkspaceList, panel: string | null | undefined): RefreshTarget | undefined {
    if (disposed || id === null || panel != null) return
    const row = list.byId[id]
    if (!row || row.running || work.archivedSessionIds.includes(id)) return
    const binding = sessions.binding?.(id)
    const resync = binding?.session.resync
    if (!binding || typeof resync !== 'function') return
    return { session: binding.session, input: conversationService()?.input.for(binding.ctx).state, resync }
  }

  function activeRefreshTarget(id: string): RefreshTarget | undefined {
    if (snapshot.activeId !== id) return
    const list = sessions.list.getSnapshot()
    if (currentSession(list, hostActive) !== id) return
    return refreshTarget(id, list, workspaces.list.getSnapshot(), activePanel())
  }

  function refreshAllowed(id: string, target: RefreshTarget | undefined): boolean {
    if (!target || movingBlanks.has(id)) return false
    const state = target.session.getSnapshot()
    const phase = target.input?.getSnapshot().phase
    return !state.running && !state.removed && !state.awaitingFirstTurn && !state.pendingSubmissions?.length
      && (state.openState === 'open' || state.openState === 'error')
      && phase !== 'adjudicating' && phase !== 'submitting' && phase !== 'sending'
  }

  function watchRefreshTarget(id: string | null, target: RefreshTarget | undefined): void {
    if (refreshWatch?.id === id && refreshWatch.target.session === target?.session && refreshWatch.target.input === target?.input) return
    refreshWatch?.stop()
    refreshWatch = undefined
    if (id === null || !target) return
    const update = () => {
      const available = !refreshes.has(id) && refreshAllowed(id, target)
      if (available !== (snapshot.refreshableId === id)) schedule()
    }
    const stopSession = target.session.subscribe?.(update)
    const stopInput = target.input?.subscribe(update)
    refreshWatch = { id, target, stop() { stopSession?.(); stopInput?.() } }
  }

  function canRefresh(id: string): boolean {
    return !refreshes.has(id) && refreshAllowed(id, activeRefreshTarget(id))
  }

  function refresh(id: string): Promise<void> {
    const pending = refreshes.get(id)
    if (pending) return pending
    // Keep the in-flight entry through the host history replacement, even
    // when the user switches away and returns before it finishes.
    const attempt = Promise.resolve().then(async () => {
      const target = activeRefreshTarget(id)
      if (!target || !refreshAllowed(id, target)) {
        throw new Error('The conversation is unavailable for refresh.')
      }
      const { session, resync } = target
      await resync.call(session)
      // Business failures may resolve the host promise and set openState.
      if (session.getSnapshot().openState !== 'open') throw new Error('Could not refresh the conversation.')
    }).finally(() => {
      refreshes.delete(id)
      schedule()
    })
    refreshes.set(id, attempt)
    schedule()
    return attempt
  }

  function neighborAfterClose(state: TabSnapshot, index: number, owner = state.tabs[index]!.workspaceId, closing?: ReadonlySet<string>): string | null {
    const { tabs, restoringTabIds } = state
    const ordered = index < 0 ? tabs : [...tabs.slice(index + 1), ...tabs.slice(0, index).reverse()]
    const neighbors = ordered.filter(tab => !restoringTabIds?.has(tab.id) && !closing?.has(tab.id))
    const neighbor = neighbors.find(tab => tab.workspaceId === owner)
      ?? neighbors.find(tab => !collapsedWorkspaceIds.includes(tab.workspaceId))
      ?? neighbors[0]
    return neighbor?.id ?? null
  }

  function panelAfterLastSession(preferred = activePanel()): string | undefined {
    const panels = navigation?.getSnapshot()
    if (preferred && preferred !== EMPTY_PANEL_ID && (!panels || panels.some(tab => tab.id === preferred))) return preferred
    return panels?.find(tab => !snapshot.restoringPanelIds?.has(tab.id))?.id
  }

  function close(id: string): void {
    if (disposed) return
    sync()
    const index = snapshot.tabs.findIndex(tab => tab.id === id)
    if (index < 0) return
    if (id === snapshot.activeId || snapshot.tabs.length === 1) {
      const target = neighborAfterClose(snapshot, index)
      previousGroupSelection = target
      navigate(target, true, target === null ? panelAfterLastSession() : undefined)
    }
    ids = ids.filter(candidate => candidate !== id)
    sync()
  }

  function selectAfterPaint(change: TabEdits, target: string | null, openPage: boolean, remainingPanel?: string): void {
    change.unsubscribe?.()
    const previous = awaitingSelection?.signal.aborted ? undefined : awaitingSelection
    const signal = layout.beginNavigation()
    if (previous) previous.signal = signal
    change.target = target
    change.remainingPanel = remainingPanel
    change.openPage = openPage
    const interrupted = () => {
      change.target = undefined
      change.openPage = false
      publish()
    }
    signal.addEventListener('abort', interrupted, { once: true })
    change.unsubscribe = () => signal.removeEventListener('abort', interrupted)
  }

  function navigateEditedSession(target: string | null, keepPage: boolean, remainingPanel?: string): void {
    const current = currentSession(sessions.list.getSnapshot(), hostActive)
    const previous = new Set(awaitingSelection?.previous)
    previous.add(current)
    previous.add(null)
    if (awaitingSelection) previous.add(awaitingSelection.id)
    const previousGroup = previousGroupSelection
    if (keepPage) previousGroupSelection = target
    try {
      navigate(target, keepPage, remainingPanel)
    } catch (error) {
      previousGroupSelection = previousGroup
      throw error
    }
    // The host can still publish its old selection after accepting this navigation.
    if (target !== null && currentSession(sessions.list.getSnapshot(), current) !== target) {
      awaitingSelection = { id: target, previous, signal: layout.beginNavigation() }
    } else awaitingSelection = undefined
  }

  // While a new page owns navigation, the host can still be displaying a session
  // the user closed. If its replacement is also closed, advance the fallback again.
  function departureAfterClose(closed?: ReadonlySet<string>): typeof closedOnDeparture {
    const list = sessions.list.getSnapshot()
    const current = currentSession(list, hostActive)
    const departure = closedOnDeparture?.id === current ? closedOnDeparture : undefined
    if (!current || (!departure && !closed?.has(current))) return
    const anchor = departure ? departure.neighbor : current
    const archived = new Set(workspaces.list.getSnapshot().archivedSessionIds)
    const available = (id: string) => id !== current && !closed?.has(id) && !archived.has(id)
      && (list.phase !== 'ready' || list.byId[id] !== undefined)
    if (anchor && available(anchor) && ids.includes(anchor)) return departure
    const tabs = snapshot.tabs.filter(tab => tab.id === anchor || available(tab.id))
    const index = tabs.findIndex(tab => tab.id === anchor)
    const owner = tabs[index]?.workspaceId ?? ownerOf(current, list)
    return { id: current, neighbor: neighborAfterClose({ ...snapshot, tabs }, index, owner) }
  }

  function currentEdits(): TabEdits {
    return edits ??= { closed: new Set(), backgroundClosed: new Set(), openPage: false, revision: 0 }
  }

  async function applyAfterPaint(change: TabEdits, afterPaint: () => Promise<void>): Promise<void> {
    const revision = ++change.revision
    publish()
    try {
      await afterPaint()
      if (disposed || edits !== change || change.revision !== revision) return
      change.unsubscribe?.()
      const { target, openPage } = change
      if (target !== undefined) {
        const remaining = change.remainingPanel && panelAfterLastSession(change.remainingPanel)
        navigateEditedSession(target, !openPage, target === null ? remaining ?? EMPTY_PANEL_ID : undefined)
      } else closedOnDeparture = departureAfterClose(change.closed)
      ids = ids.filter(id => !change.closed.has(id))
    } catch (error) {
      if (!disposed && edits === change && change.revision === revision) {
        // Background closes do not depend on a later attempt to open a different tab.
        ids = ids.filter(id => !change.backgroundClosed.has(id))
      }
      throw error
    } finally {
      if (edits === change && change.revision === revision) {
        change.unsubscribe?.()
        edits = undefined
        if (!disposed) {
          sync()
          publish()
        }
      }
    }
  }

  function openAfterPaint(id: string, afterPaint: () => Promise<void>): Promise<void> {
    if (disposed) return Promise.resolve()
    const change = currentEdits()
    change.closed.delete(id)
    change.backgroundClosed.delete(id)
    selectAfterPaint(change, id, true)
    return applyAfterPaint(change, afterPaint)
  }

  function closeTabsAfterPaint(closing: Iterable<string>, target: string | null | undefined, afterPaint: () => Promise<void>, remainingPanel?: string): Promise<void> {
    const change = currentEdits()
    const navigateOnClose = target !== undefined && !displayed.isCreatingTabSelected
    if (navigateOnClose) selectAfterPaint(change, target, change.openPage, remainingPanel)
    for (const id of closing) {
      change.closed.add(id)
      if (!navigateOnClose) change.backgroundClosed.add(id)
    }
    return applyAfterPaint(change, afterPaint)
  }

  function closeWithNeighborAfterPaint(closing: ReadonlySet<string>, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void> {
    const { tabs, activeId } = displayed
    const index = tabs.findIndex(tab => closing.has(tab.id))
    if (disposed || index < 0) return Promise.resolve()
    const target = closing.size === tabs.length || (activeId !== null && closing.has(activeId))
      ? neighborAfterClose(displayed, index, tabs[index]!.workspaceId, closing) : undefined
    const panel = target === null && remainingPanel !== null ? panelAfterLastSession(remainingPanel) : undefined
    return closeTabsAfterPaint(closing, target, afterPaint, panel)
  }

  function closeAfterPaint(id: string, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void> {
    return closeWithNeighborAfterPaint(new Set([id]), afterPaint, remainingPanel)
  }

  function closeGroupAfterPaint(workspaceId: string, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void> {
    if (!workspaceId) return Promise.resolve()
    const { tabs, restoringTabIds } = displayed
    const closing = new Set(tabs.filter(tab => tab.workspaceId === workspaceId && !restoringTabIds?.has(tab.id)).map(tab => tab.id))
    return closeWithNeighborAfterPaint(closing, afterPaint, remainingPanel)
  }

  function tabsToRight(state: TabSnapshot, id: string, sameGroup: boolean): Set<string> {
    const { tabs, restoringTabIds } = state
    const index = tabs.findIndex(tab => tab.id === id)
    if (index < 0) return new Set()
    const owner = tabs[index]!.workspaceId
    return new Set(tabs.slice(index + 1)
      .filter(tab => !restoringTabIds?.has(tab.id) && (!sameGroup || tab.workspaceId === owner)).map(tab => tab.id))
  }

  function closeToRightAfterPaint(id: string, sameGroup: boolean, afterPaint: () => Promise<void>): Promise<void> {
    const closing = tabsToRight(displayed, id, sameGroup)
    if (disposed || !closing.size) return Promise.resolve()
    const target = displayed.activeId !== null && closing.has(displayed.activeId) ? id : undefined
    return closeTabsAfterPaint(closing, target, afterPaint)
  }

  function closeToRight(id: string, sameGroup: boolean): void {
    if (disposed) return
    sync()
    const closing = tabsToRight(snapshot, id, sameGroup)
    if (!closing.size) return
    if (snapshot.activeId !== null && closing.has(snapshot.activeId)) {
      previousGroupSelection = id
      navigate(id, true)
    }
    ids = ids.filter(candidate => !closing.has(candidate))
    sync()
  }

  function move(id: string, toIndex: number): void {
    if (disposed || !Number.isInteger(toIndex)) return
    sync()
    const source = snapshot.tabs.find(tab => tab.id === id)
    const target = snapshot.tabs[Math.max(0, Math.min(snapshot.tabs.length - 1, toIndex))]
    if (!source || !target || source.id === target.id || source.workspaceId !== target.workspaceId) return
    const group = snapshot.tabs.filter(tab => tab.workspaceId === source.workspaceId).map(tab => tab.id)
    const slots = new Set(group)
    const to = group.indexOf(target.id)
    group.splice(group.indexOf(id), 1)
    group.splice(to, 0, id)
    let index = 0
    ids = ids.map(key => slots.has(key) ? group[index++]! : key)
    sync()
  }

  function blankDropAllowed(id: string, workspaceId?: string): boolean {
    const list = sessions.list.getSnapshot()
    const row = list.byId[id]
    const work = workspaces.list.getSnapshot()
    const owner = ownerOf(id, list)
    return !disposed && !!conversationService()?.input && ids.includes(id) && row?.blank === true && !row.running
      && row.origin !== 'subagent' && !work.archivedSessionIds.includes(id)
      && work.items.some(workspace => workspace.workspaceId !== owner
        && (workspaceId === undefined || workspace.workspaceId === workspaceId))
  }

  function canMoveBlank(id: string, workspaceId?: string): boolean {
    return !movingBlanks.has(id) && blankDropAllowed(id, workspaceId)
  }

  function readBlankDraft(id: string) {
    const scope = sessions.scope?.(id)
    const state = scope && sessions.sessionOf?.(scope)?.getSnapshot()
    const input = scope && conversationService()?.input.for(scope)
    const draft = input?.state.getSnapshot()
    if (!state?.blank || state.running || state.removed || state.awaitingFirstTurn || state.pendingSubmissions?.length
      || !input || !draft || (draft.phase !== 'plain' && draft.phase !== 'claimed') || draft.queue.length) {
      throw new Error('The conversation is no longer available as a blank draft.')
    }
    const draftDocument = input.draftSnapshot
    if (!draftDocument && (draft.occurrences?.length || draft.phase === 'claimed')) {
      throw new Error('The host cannot transfer a structured draft.')
    }
    const text = draftDocument?.text ?? draft.draft
    const hasStructure = !!draftDocument && Boolean(draftDocument.references.length || draftDocument.quotes?.length || draftDocument.command !== undefined)
    return { input, draftDocument, text, hasStructure, attachmentIds: draft.attachmentIds }
  }

  async function moveBlank(id: string, workspaceId: string, beforeLanding?: (targetId: string) => void, beforeId?: string | null): Promise<void> {
    if (!canMoveBlank(id, workspaceId)) return
    movingBlanks.add(id)
    schedule()
    let sourceRef: SessionReference | undefined
    let targetRef: SessionReference | undefined
    try {
      sourceRef = sessions.retain?.(id, { source: 'dsh-tab-bar' })
      await sourceRef?.ready
      if (!blankDropAllowed(id, workspaceId)) return
      readBlankDraft(id)
      const targetId = await sessions.create({ workspaceId })
      if (!blankDropAllowed(id, workspaceId)) return
      targetRef = sessions.retain?.(targetId, { source: 'dsh-tab-bar' })
      await targetRef?.ready
      if (!blankDropAllowed(id, workspaceId)) return

      const from = readBlankDraft(id)
      const to = readBlankDraft(targetId)
      if (to.text || to.hasStructure || to.attachmentIds.length) throw new Error('The destination already has a draft.')
      if (from.hasStructure && !to.draftDocument) throw new Error('The host cannot transfer a structured draft.')
      const { attachmentIds } = from
      const draft = to.draftDocument ? from.draftDocument ?? from.text : from.text
      const hasDraft = Boolean(from.text || from.hasStructure)
      const conversation = conversationService()
      if (attachmentIds.length && !conversation?.rebindDraftFiles) throw new Error('The host cannot transfer draft attachments.')
      const activate = snapshot.activeId === id
      let attachmentsAdded = false
      let draftAttempted = false
      try {
        if (attachmentIds.length) {
          if (!to.input.addAttachments(attachmentIds)) throw new Error('The destination refused the attachments.')
          attachmentsAdded = true
          conversation?.rebindDraftFiles?.(targetId, attachmentIds, true)
        }
        if (hasDraft) {
          draftAttempted = true
          to.input.setDraft(draft)
        }
        beforeLanding?.(targetId)
        if (activate) navigate(targetId, true)
      } catch (error) {
        try {
          if (draftAttempted) to.input.setDraft('')
        } finally {
          if (attachmentsAdded) {
            try { conversation?.rebindDraftFiles?.(id, attachmentIds, true) }
            finally { for (const attachment of attachmentIds) to.input.removeAttachment(attachment) }
          }
        }
        throw error
      }
      if (hasDraft) from.input.setDraft('')
      for (const attachment of attachmentIds) from.input.removeAttachment(attachment)

      pendingOwners.set(targetId, workspaceId)
      if (beforeId === undefined) {
        ids = ids.map(open => open === id ? targetId : open)
      } else {
        ids = ids.filter(open => open !== id && open !== targetId)
        const anchor = beforeId && ownerOf(beforeId, sessions.list.getSnapshot()) === workspaceId ? ids.indexOf(beforeId) : -1
        ids.splice(anchor >= 0 ? anchor : ids.length, 0, targetId)
      }
      recent = recent.map(open => open === id ? targetId : open)
      if (targetRef && !references.has(targetId)) {
        references.set(targetId, targetRef)
        targetRef = undefined
      }
      sync()
    } finally {
      sourceRef?.release()
      targetRef?.release()
      movingBlanks.delete(id)
      schedule()
    }
  }

  function toggleGroup(workspaceId: string): void {
    if (disposed) return
    sync()
    if (!workspaceId || !groupOrder.has(workspaceId)) return
    if (collapsedWorkspaceIds.includes(workspaceId)) {
      collapsedWorkspaceIds = collapsedWorkspaceIds.filter(id => id !== workspaceId)
    } else {
      collapsedWorkspaceIds = [...collapsedWorkspaceIds, workspaceId]
    }
    sync()
  }

  async function create(workspaceId?: string, afterPaint?: () => Promise<void>): Promise<void> {
    if (disposed) return
    const list = sessions.list.getSnapshot()
    const work = workspaces.list.getSnapshot()
    if (workspaceId !== undefined && !work.items.some(item => item.workspaceId === workspaceId)) {
      throw new Error('The selected workspace is no longer available.')
    }
    const current = edits || awaitingSelection ? displayed.activeId : currentSession(list, hostActive)
    const target = workspaceId ?? defaultWorkspace(current, list, work)
    foreground?.unsubscribe()
    const navigation = layout.beginNavigation()
    const order = ++nextCreation
    pendingCreations.set(order, target ?? '')
    let loadingTimer: ReturnType<typeof setTimeout> | undefined
    let foregroundSignal = navigation
    const unsubscribe = () => {
      clearTimeout(loadingTimer)
      foregroundSignal.removeEventListener('abort', interrupted)
    }
    const interrupted = () => {
      if (foreground?.order !== order) return
      unsubscribe()
      foreground = undefined
      publishCreation()
    }
    foreground = { order, showLoadingPage: false, unsubscribe }
    navigation.addEventListener('abort', interrupted, { once: true })
    try {
      publishCreation()
      if (afterPaint) await afterPaint()
      if (disposed) return
      if (foreground?.order === order) {
        loadingTimer = setTimeout(() => {
          if (foreground?.order !== order) return
          foreground.showLoadingPage = true
          publishCreation()
        }, CREATION_LOADING_DELAY_MS)
      }
      const id = await sessions.create(target ? { workspaceId: target } : {})
      unsubscribe()
      if (disposed) return
      // Explicit creation can resolve before the workspace membership feed arrives.
      if (target) pendingOwners.set(id, target)
      if (!ids.includes(id)) {
        const after = ids.findIndex(other => (creationOrder.get(other) ?? -1) > order)
        if (after < 0) ids.push(id)
        else ids.splice(after, 0, id)
      }
      creationOrder.set(id, order)
      if (!navigation.aborted) {
        // Opening the new page aborts our original signal. Some hosts still report the old
        // main session at this point, so follow their selection confirmation if needed.
        navigateEditedSession(id, false)
        if (foreground?.order === order && awaitingSelection?.id === id) {
          awaitingSelection.creation = order
          foregroundSignal = awaitingSelection.signal
          foregroundSignal.addEventListener('abort', interrupted, { once: true })
        }
      }
    } catch (error) {
      if (!disposed && !navigation.aborted && foreground?.order === order) {
        const departure = departureAfterClose(edits?.closed)
        if (departure) {
          unsubscribe()
          try {
            navigateEditedSession(departure.neighbor, true, departure.neighbor === null ? panelAfterLastSession() : undefined)
            closedOnDeparture = undefined
          } catch { /* The host could not switch away. Report the original creation error. */ }
        }
      }
      throw error
    } finally {
      if (awaitingSelection?.creation !== order) {
        unsubscribe()
        if (foreground?.order === order) foreground = undefined
      }
      pendingCreations.delete(order)
      if (!pendingCreations.size) creationOrder.clear()
      const before = displayed
      sync()
      // A background failure can release a color without changing the visible placeholder.
      if (!disposed && displayed === before && target) publish()
    }
  }

  return {
    getSnapshot: () => displayed,
    subscribeTaskRequests(notify) {
      if (disposed) return () => {}
      requestListeners.add(notify)
      return () => { requestListeners.delete(notify) }
    },
    getWorkspaceSessions,
    getSessionUpdatedAt: id => sessions.list.getSnapshot().byId[id]?.updatedAt,
    subscribeWorkspaceSessions(notify) {
      if (disposed) return () => {}
      workspaceSessionListeners.add(notify)
      return () => {
        workspaceSessionListeners.delete(notify)
        if (!workspaceSessionListeners.size) workspaceSessionCache.clear()
      }
    },
    subscribe: notify => {
      if (disposed) return () => {}
      listeners.add(notify)
      return () => { listeners.delete(notify) }
    },
    observePanel(id) {
      if (layout.panelInfo) return
      // Legacy hosts report the panel through the strip, including its first render.
      if (id === null && observedPanel !== undefined && closedOnDeparture?.startup) closedOnDeparture = undefined
      else if (observedPanel === id) return
      observedPanel = id
      schedule()
    },
    beginPanelNavigation() {
      panelNavigation = layout.beginNavigation()
      return panelNavigation
    },
    selectPanel(id) {
      if (id === null && closedOnDeparture && currentSession(sessions.list.getSnapshot(), hostActive) === closedOnDeparture.id) {
        // Returning from the panel must not reopen the session closed on the way in.
        navigateEditedSession(snapshot.activeId, false)
        closedOnDeparture = undefined
        sync()
      } else layout.selectPanel(id)
    },
    open, openAfterPaint, canRefresh, refresh, close, closeAfterPaint, closeGroupAfterPaint, closeToRight, closeToRightAfterPaint,
    move, canMoveBlank, moveBlank, toggleGroup, create,
    followStatus(source) {
      if (disposed) return () => {}
      statusSource = source
      const stop = source.subscribe(schedule)
      sync()
      return () => {
        stop()
        if (statusSource !== source) return
        statusSource = undefined
        schedule()
      }
    },
    followPendingInteractions(source) {
      if (disposed) return () => {}
      pendingSource = source
      const stop = source.subscribe(schedule)
      sync()
      return () => {
        stop()
        if (pendingSource !== source) return
        pendingSource = undefined
        schedule()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      foreground?.unsubscribe()
      foreground = undefined
      pendingCreations.clear()
      if (snapshot.creatingWorkspace !== null || snapshot.foregroundCreation !== null) {
        snapshot = { ...snapshot, ...creationProjection() }
        displayed = snapshot
      }
      edits?.unsubscribe?.()
      edits = undefined
      stopPanelWait()
      stopWatchingPanels?.()
      coveredWatch?.stop()
      refreshWatch?.stop()
      refreshWatch = undefined
      for (const stop of stops) stop()
      listeners.clear()
      requestListeners.clear()
      requestHistory.clear()
      workspaceSessionListeners.clear()
      workspaceSessionCache.clear()
      for (const ref of references.values()) ref.release()
      references.clear()
    },
  }
}
