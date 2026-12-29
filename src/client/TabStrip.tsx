import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type DOMAttributes, type PointerEvent as ReactPointerEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { Menu, relativeTime, StateDot, Toast, type MenuItem } from '@deepseek-ai/dsh-client-ui-primitives'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type { PropsRuntime, Translate } from '@deepseek-ai/dsh-client-ui-slots'
import { canBulkClose, EMPTY_PANEL_ID, type SessionTab, type TabController, type TabSnapshot } from './controller.ts'
import type { TabKey } from './locales.ts'
import { TaskCenter } from './TaskCenter.tsx'
import { PinIcon } from './PinIcon.tsx'
import { tabState, taskDotStates, taskGroup } from './taskGroups.ts'
import { AboutButton } from './AboutDialog.tsx'
import { NavigationIcon, type NavigationTab, type NavigationTabs } from './navigationTabs.tsx'
import type { TimelineInstaller } from './timelineInstaller.ts'
import { npmPluginUrl, type PluginUpdateStore } from './updates.ts'
import { TabSurface } from './TabSurface.tsx'
import { afterPaint } from './afterPaint.ts'
import { FadingLabel } from './FadingLabel.tsx'
import { WorkspaceGroup, type WorkspaceContextMenu } from './WorkspaceGroup.tsx'
import { animateTabLanding, sidebarWorkspaceDrop, startTabPointerDrag } from './tabDrag.ts'
import type { TabMenuAction, TabMenuBridge } from './tabMenu.ts'
import { workspaceColor, workspaceInk, workspaceLine, workspaceOrderWithPending } from './workspaceColor.ts'
import css from './tabs.module.css'
import compactHeader from './compactHeader.module.css'

// A conversation mounts its header under its own slot. Navigation pages instead
// share the center column that contains the keyed main slot.
const conversationSelector = '[data-slot="main.conversation"] > [data-phase], [data-dsh-tab-bar-empty]'

type StripTab = SessionTab & { readonly panel?: NavigationTab }
type HintContent = string | Pick<SessionTab, 'id' | 'forkSource'>
const tabShortcuts = 'Delete Control+ArrowLeft Control+ArrowRight Control+Shift+PageUp Control+Shift+PageDown'

const hintIcons = {
  fork: <><circle cx="4" cy="3" r="1.8" /><circle cx="12" cy="4" r="1.8" /><circle cx="4" cy="13" r="1.8" /><path d="M4 5v6m8-5c0 4-8 1-8 5" /></>,
  workspace: <path d="M2 5.5V4a1 1 0 0 1 1-1h3l1.5 2H13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z" />,
  activity: <><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></>,
}

function HintRow({ icon, text }: { icon: keyof typeof hintIcons, text?: string }) {
  if (!text) return null
  return <div className={css.hintMeta}>
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {hintIcons[icon]}
    </svg>
    <span>{text}</span>
  </div>
}

function ConversationIcon({ fork }: { fork: boolean }) {
  if (fork) return <svg className={css.conversationIcon} viewBox="0 0 16 16" aria-hidden="true" data-dsh-tab-bar="fork-icon">
    {hintIcons.fork}
  </svg>
  return <svg className={css.conversationIcon} viewBox="0 0 16 16" aria-hidden="true" data-dsh-tab-bar="conversation-icon">
    <path d="M4 3h8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H6.5L3 13.5v-2.8a2 2 0 0 1-1-1.7V5a2 2 0 0 1 2-2Z" />
  </svg>
}

function CreationOverlay({ mount, showPage, message }: { mount: HTMLElement, showPage: boolean, message: string }) {
  const overlay = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const layer = overlay.current
    const parent = layer?.parentElement
    if (!layer || !parent || CSS.supports('interactivity', 'inert')) return
    // Use native inert where the browser cannot apply it via CSS to the old page.
    const changed = new Set<HTMLElement>()
    const blockHostContent = () => {
      for (const node of changed) {
        if (node.parentElement === parent) continue
        node.inert = false
        changed.delete(node)
      }
      for (let node = mount.nextElementSibling; node; node = node.nextElementSibling) {
        if (node instanceof HTMLElement && node !== layer && !node.inert) {
          node.inert = true
          changed.add(node)
        }
      }
    }
    blockHostContent()
    const observer = new MutationObserver(blockHostContent)
    observer.observe(parent, { childList: true })
    return () => {
      observer.disconnect()
      for (const node of changed) node.inert = false
    }
  }, [mount])
  return <div ref={overlay} className={showPage ? `${css.creationGuard} ${css.creatingPage}` : css.creationGuard}
    data-dsh-tab-bar={showPage ? 'creating-page' : 'creation-guard'}
    role={showPage ? 'status' : undefined} aria-hidden={showPage ? undefined : true}>
    {showPage && <><StateDot state="ongoing" size={22} /><span>{message}</span></>}
  </div>
}

const statusLabels = {
  question: 'tab.waitingAnswer',
  approval: 'tab.waitingApproval',
  'plan-review': 'tab.planReview',
  running: 'tab.running',
  subagent: 'tasks.subagent',
  done: 'tab.unread',
  failed: 'tab.failed',
} as const

interface WorkspaceLanding {
  readonly previous: ReadonlyMap<Element, number>
  readonly moved: Map<string, number>
}

function revealTab(list: HTMLElement, item: HTMLElement): void {
  const area = list.getBoundingClientRect()
  const tab = item.getBoundingClientRect()
  const padding = getComputedStyle(list)
  const left = area.left + parseFloat(padding.paddingLeft)
  const right = area.right - parseFloat(padding.paddingRight)
  if (tab.left < left) list.scrollLeft += tab.left - left
  else if (tab.right > right) list.scrollLeft += tab.right - right
}

function tabWidthSample(list: HTMLElement): HTMLElement | null {
  // A panel can shrink further than a session. Its width provides the shared
  // flex basis while each session still respects its own minimum. Never use
  // a partially folded session as the width for the whole strip.
  return list.querySelector<HTMLElement>('[data-tab-panel]')
    ?? list.querySelector<HTMLElement>('[data-tab-workspace]:not([data-group-motion])')
}

function groupTransitions(list: HTMLElement) {
  return list.getAnimations({ subtree: true }).filter(animation =>
    animation instanceof CSSTransition && (animation.transitionProperty === '--dsh-tab-bar-open'
      || animation.transitionProperty === 'grid-template-columns'))
}

function markOverflow(list: HTMLElement): void {
  list.toggleAttribute('data-overflow-start', list.scrollLeft > 1)
  list.toggleAttribute('data-overflow-end', list.scrollWidth - list.clientWidth - list.scrollLeft > 1)
}

function isMouseClick(event: MouseEvent): boolean {
  if (!event.detail) return false
  if ('pointerType' in event.nativeEvent) return event.nativeEvent.pointerType === 'mouse'
  return matchMedia('(hover: hover) and (pointer: fine)').matches
}

function useTabMount(navigationPage: boolean): { seat: HTMLDivElement } | null {
  const [seat] = useState(() => {
    const seat = document.createElement('div')
    seat.dataset.dshTabBar = 'mount'
    seat.classList.add(css.mount, compactHeader.anchor)
    return seat
  })
  const [attachment, setAttachment] = useState<{ seat: HTMLDivElement } | null>(null)
  const focusedControl = useRef<string | null>(null)
  useEffect(() => {
    const forget = () => { focusedControl.current = null }
    const trackFocus = (event: FocusEvent) => {
      const button = event.target
      forget()
      if (!(button instanceof HTMLButtonElement) || !seat.contains(button) || !button.matches(':focus-visible')) return
      const control = button.dataset.dshTabBar
      if (control === 'group' || control === 'group-close') {
        const id = button.closest<HTMLElement>('[data-workspace-id]')?.dataset.workspaceId
        if (id) focusedControl.current = `[data-workspace-id="${CSS.escape(id)}"] [data-dsh-tab-bar="${control}"]`
      } else if (control === 'tab') {
        const id = button.dataset.sessionId ?? button.dataset.panelId
        if (id) focusedControl.current = `[role="tab"][data-${button.dataset.sessionId ? 'session' : 'panel'}-id="${CSS.escape(id)}"]`
      }
    }
    document.addEventListener('focusin', trackFocus)
    document.addEventListener('pointerdown', forget, true)
    window.addEventListener('blur', forget)
    return () => {
      document.removeEventListener('focusin', trackFocus)
      document.removeEventListener('pointerdown', forget, true)
      window.removeEventListener('blur', forget)
    }
  }, [seat])
  useLayoutEffect(() => {
    // Moving the portal between host panels blurs its focused keyboard control.
    if (attachment && focusedControl.current && document.activeElement === document.body) {
      seat.querySelector<HTMLButtonElement>(focusedControl.current)?.focus({ preventScroll: true })
    }
  }, [attachment, seat])
  useLayoutEffect(() => () => seat.remove(), [seat])
  useLayoutEffect(() => {
    const locate = (): void => {
      if (seat.isConnected && observerTarget === seat.parentElement) return
      observer.disconnect()
      const panel = navigationPage
        ? document.querySelector('[data-slot="main"]')?.parentElement
        : document.querySelector<HTMLElement>(conversationSelector)
      if (panel) {
        if (seat.parentElement !== panel) panel.prepend(seat)
        observerTarget = panel
        // A session switch or a main-panel change can replace an ancestor. Avoid
        // observing streamed message mutations while the tab strip is mounted.
        for (let node: Element | null = panel; node; node = node.parentElement) {
          observer.observe(node, { childList: true })
        }
        // Keep the portal node, but let layout effects see that it moved to a new panel.
        setAttachment({ seat })
      } else {
        seat.remove()
        setAttachment(null)
        observer.observe(document.body, { childList: true, subtree: true })
      }
    }
    let observerTarget: Element | undefined
    const observer = new MutationObserver(() => {
      if (!seat.isConnected) flushSync(locate)
    })
    locate()
    return () => observer.disconnect()
  }, [navigationPage, seat])
  return attachment
}

export interface TabStripProps extends Pick<PropsRuntime<'shell.overlay'>, 'usePanelInfo'> {
  useContextMenu?: () => WorkspaceContextMenu | undefined
  controller: TabController
  menu: TabMenuBridge
  installer: TimelineInstaller
  updates: PluginUpdateStore
  navigation: NavigationTabs
  t: Translate<TabKey>
  workspaceText: Translate
}

const noContextMenu = () => undefined

export function TabStrip({ controller, menu, installer, updates, navigation, t, workspaceText, usePanelInfo, useContextMenu = noContextMenu }: TabStripProps) {
  const contextMenu = useContextMenu()
  const panelId = usePanelInfo(panel => panel.activePanelId)
  // A pending action can fail after its last tab (and OpenTabStrip) has disappeared.
  const [error, setError] = useState<TabKey | null>(null)
  useEffect(() => {
    if (!error) return
    const timer = window.setTimeout(() => setError(null), 5000)
    return () => window.clearTimeout(timer)
  }, [error])
  useLayoutEffect(() => {
    controller.observePanel(panelId)
    navigation.observe(panelId)
  }, [controller, navigation, panelId])
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  const panelTabs = useSyncExternalStore(navigation.subscribe, navigation.getSnapshot)
  const navigationPage = panelId !== null && panelId !== EMPTY_PANEL_ID
  // A quickly closed panel can still own the strip until the host selects its replacement.
  const activePanel = panelTabs.find(tab => tab.id === panelId) ?? navigation.panel(panelId)
  const { restoringPanelIds } = snapshot
  const visiblePanels = useMemo(() => restoringPanelIds
    ? panelTabs.filter(tab => !restoringPanelIds.has(tab.id))
    : panelTabs, [panelTabs, restoringPanelIds])
  if ((!snapshot.restoringTabIds && !snapshot.tabs.length && !panelTabs.length && snapshot.creatingWorkspace == null && !snapshot.closingLastTab) || (navigationPage && !activePanel)) {
    return error && createPortal(<span className={css.error} role="alert" data-dsh-tab-bar="error">{t(error)}</span>, document.body)
  }
  return <OpenTabStrip controller={controller} menu={menu} installer={installer} updates={updates}
    navigation={navigation} t={t} workspaceText={workspaceText} snapshot={snapshot} panelTabs={visiblePanels} activePanel={activePanel}
    contextMenu={contextMenu} error={error} setError={setError} />
}

function useActivityAge(controller: TabController, id: string | undefined, workspaceText: Translate) {
  const subscribe = useCallback((notify: () => void) => {
    if (!id) return () => {}
    const unsubscribe = controller.subscribeWorkspaceSessions(notify)
    const timer = window.setInterval(notify, 60_000)
    return () => { window.clearInterval(timer); unsubscribe() }
  }, [controller, id])
  return useSyncExternalStore(subscribe, () => {
    const at = id && controller.getSessionUpdatedAt(id)
    if (!at || !Number.isFinite(at) || at < 0) return undefined
    const { unit, n } = relativeTime(at, Date.now())
    if (unit === 'now') return workspaceText('time.now')
    return workspaceText('time.ago', { t: workspaceText(`time.${unit}`, { n }) })
  })
}

function OpenTabStrip({ controller, menu: menuBridge, installer, updates, navigation, t, workspaceText, snapshot, panelTabs, activePanel, contextMenu, error, setError }:
Omit<TabStripProps, 'usePanelInfo' | 'useContextMenu'> & {
  snapshot: TabSnapshot, panelTabs: readonly NavigationTab[], activePanel?: NavigationTab, contextMenu?: WorkspaceContextMenu,
  error: TabKey | null, setError: (error: TabKey | null) => void,
}) {
  const attachment = useTabMount(activePanel !== undefined)
  const mount = attachment?.seat ?? null
  const availableVersion = useSyncExternalStore(updates.subscribe, updates.getSnapshot)
  const updateLabel = availableVersion ? t('update.details', { version: availableVersion }) : null
  const { tabs: allTabs, restoringTabIds, workspaces, collapsedWorkspaceIds, workspaceColorSlots } = snapshot
  const { creatingWorkspace, isCreatingTabSelected, showCreationLoadingPage } = snapshot
  const creatingTab = useRef<HTMLDivElement>(null)
  const tabs = useMemo(() => restoringTabIds ? allTabs.filter(tab => !restoringTabIds.has(tab.id)) : allTabs, [allTabs, restoringTabIds])
  const showCreateButton = restoringTabIds === null || tabs.length > 0 || panelTabs.length > 0
  const sessionId = snapshot.activeId && !restoringTabIds?.has(snapshot.activeId) ? snapshot.activeId : null
  const conversationPanel = allTabs.length ? null : EMPTY_PANEL_ID
  const panelId = (panel: NavigationTab) => 'panel:' + panel.id
  const [pendingPanel, setPendingPanel] = useState<{ id: string | null, signal: AbortSignal } | null>(null)
  const [closingPanels, setClosingPanels] = useState<readonly string[]>([])
  const [closedBehindCreation, setClosedBehindCreation] = useState<NavigationTab['id'] | null>(null)
  const panelNavigation = useRef<AbortSignal | null>(null)
  const mounted = useRef(true)
  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const hostTab = activePanel ? (panelTabs.includes(activePanel) ? panelId(activePanel) : null) : sessionId
  const pendingTab = snapshot.pendingPanelId ? 'panel:' + snapshot.pendingPanelId : snapshot.pendingSelectionId
  const activeId = pendingPanel && !pendingPanel.signal.aborted
    ? (pendingPanel.id === null ? sessionId : 'panel:' + pendingPanel.id)
    : pendingTab ?? hostTab
  const selectedTabId = isCreatingTabSelected ? null : activeId
  const displayedPanels: StripTab[] = panelTabs.filter(panel => panel.id !== closedBehindCreation && !closingPanels.includes(panel.id)).map(panel => ({
    id: panelId(panel), title: panel.title, running: false, workspaceId: '', panel,
  }))
  const collapsed = new Set(collapsedWorkspaceIds)
  const selectedSession = tabs.find(tab => tab.id === selectedTabId)
  const selectedInCollapsedGroup = !!selectedSession && collapsed.has(selectedSession.workspaceId)
  const groupPins = selectedSession && tabs.reduce((n, tab) =>
    tab.pinned && tab.workspaceId === selectedSession.workspaceId ? n + 1 : n, 0)
  const visibleTabs: StripTab[] = [...tabs.filter(tab => tab.id === selectedTabId || !collapsed.has(tab.workspaceId)), ...displayedPanels]
  const scroller = useRef<HTMLDivElement>(null)
  const createButton = useRef<HTMLButtonElement>(null)
  const rightActions = useRef<HTMLDivElement>(null)
  const tabButtons = useRef(new Map<string, HTMLButtonElement>())
  // An empty string means the add button. Session ids are always nonempty.
  const pendingFocus = useRef<string | null>(null)
  const expandingGroup = useRef<{ button: HTMLButtonElement, left: number } | null>(null)
  const [togglingGroups, setTogglingGroups] = useState<ReadonlySet<string> | null>(null)
  const [heldGroupWidth, setHeldGroupWidth] = useState<string | null>(null)
  const widthAnimation = useRef<Animation | null>(null)
  const widthAtClose = useRef<{ mount: number, actions: number } | null>(null)
  const stopDrag = useRef<(() => void) | undefined>(undefined)
  const workspaceLanding = useRef<WorkspaceLanding | null>(null)
  const workspaceAnimations = useRef<Animation[]>([])
  const strip = useRef<HTMLDivElement>(null)
  const errorNode = useRef<HTMLSpanElement>(null)
  const [refreshing, setRefreshing] = useState<ReadonlySet<string>>(() => new Set())
  const activeTab = useRef(activeId)
  const refreshToastSequence = useRef(0)
  const [refreshFeedback, setRefreshFeedback] = useState<{ id: string, ok: boolean, sequence: number } | null>(null)
  const currentRefreshFeedback = refreshFeedback?.id === activeId ? refreshFeedback : null
  const refreshToast = currentRefreshFeedback?.ok ? currentRefreshFeedback : null
  const visibleError = currentRefreshFeedback?.ok === false ? 'error.refresh' : error
  const dismissRefreshToast = useCallback(() => {
    setRefreshFeedback(current => current === refreshToast ? null : current)
  }, [refreshToast])
  // The tab holding keyboard focus. Arrow keys move it without opening the session.
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const showTasks = tabs.length > 0 || !!restoringTabIds?.size
  const [tasksOpen, setTasksOpen] = useState(false)
  useLayoutEffect(() => {
    if (!showTasks) setTasksOpen(false)
  }, [showTasks])
  const [previewWorkspaceId, setPreviewWorkspaceId] = useState<string | null>(null)
  const hintNode = useRef<HTMLDivElement>(null)
  const hintTimer = useRef<number | undefined>(undefined)
  const [hint, setHint] = useState<{ content: HintContent, anchor: HTMLElement, keyboard?: boolean } | null>(null)
  const [menu, setMenu] = useState<{ tabId: string, anchor: DOMRect, returnFocus: HTMLElement | null } | null>(null)
  const menuAnchor = menu?.anchor
  const getMenuAnchor = useCallback(() => menuAnchor ?? null, [menuAnchor])

  useLayoutEffect(() => {
    activeTab.current = activeId
    setRefreshFeedback(current => current?.id === activeId ? current : null)
  }, [activeId])

  useLayoutEffect(() => () => { stopDrag.current?.() }, [mount])
  useLayoutEffect(() => () => {
    for (const animation of workspaceAnimations.current) animation.cancel()
  }, [])

  const workspacesById = new Map(workspaces.map(workspace => [workspace.id, workspace]))
  const workspaceName = (id: string) => workspacesById.get(id)?.name ?? (id || t('workspace.ungrouped'))
  const tabTitle = (tab: Pick<SessionTab, 'title'>) => tab.title.trim() || t('tab.untitled')
  const forkLabel = (tab: SessionTab) => tab.forkSource && t('tab.forkFrom', { name: tabTitle(tab.forkSource) })
  const content = hint?.content
  const hintedTab = typeof content === 'object' ? tabs.find(tab => tab.id === content.id) : undefined
  const hintTitle = typeof content === 'string' ? content : hintedTab && tabTitle(hintedTab)
  const hintDetail = hintedTab && t('group.title', { name: workspaceName(hintedTab.workspaceId) })
  const source = hintedTab?.forkSource
  const age = useActivityAge(controller, hintedTab?.id, workspaceText)
  const hintActivity = age && t('tab.lastActive', { time: age })

  const showHint = (anchor: HTMLElement, content: HintContent, delay: number): void => {
    window.clearTimeout(hintTimer.current)
    if (tasksOpen || menu || menuBridge.isOpen() || hint?.anchor === anchor) return
    setHint(null)
    hintTimer.current = window.setTimeout(() => {
      if (anchor.isConnected && !anchor.closest('[data-reordering]') && !menuBridge.isOpen()) setHint({ content, anchor })
    }, delay)
  }
  const hideHint = useCallback(() => {
    window.clearTimeout(hintTimer.current)
    setHint(null)
  }, [])
  // Let the pointer cross the gap between a fork tab and its return action.
  const leaveHint = () => {
    if (!source) return hideHint()
    if (hintNode.current?.contains(document.activeElement)) return
    window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(hideHint, 160)
  }
  useEffect(() => {
    const dismissOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') hideHint()
    }
    window.addEventListener('keydown', dismissOnEscape)
    window.addEventListener('blur', hideHint)
    window.addEventListener('resize', hideHint)
    return () => {
      window.clearTimeout(hintTimer.current)
      window.removeEventListener('keydown', dismissOnEscape)
      window.removeEventListener('blur', hideHint)
      window.removeEventListener('resize', hideHint)
    }
  }, [hideHint])

  function hintProps(content: HintContent, hoverDelay = 450): DOMAttributes<HTMLButtonElement> {
    return {
      onPointerEnter(event) {
        if (event.pointerType === 'mouse' && !event.buttons) showHint(event.currentTarget, content, hoverDelay)
      },
      onFocus(event) {
        if (event.currentTarget.matches(':focus-visible')) showHint(event.currentTarget, content, 0)
      },
      onPointerLeave: leaveHint,
      onPointerDown: hideHint,
      onBlur(event) {
        if (!hintNode.current?.contains(event.relatedTarget)) hideHint()
      },
    }
  }

  // Centered below its anchor and kept 12px inside the viewport, like the host tooltip.
  useLayoutEffect(() => {
    const node = hintNode.current
    if (!hint) return
    if (!hint.anchor.isConnected || tasksOpen || menu || menuBridge.isOpen()) {
      hideHint()
      return
    }
    // Don't leave a stale action under the pointer or revive it on unarchive.
    if (typeof content === 'object' && content.forkSource && content.forkSource.id !== source?.id) {
      if (hint.keyboard && document.activeElement === document.body) hint.anchor.focus({ preventScroll: true })
      hideHint()
      return
    }
    if (!node) return
    const anchor = hint.anchor.getBoundingClientRect()
    const margin = 12
    const width = node.offsetWidth
    const left = Math.max(margin, Math.min(anchor.left + (anchor.width - width) / 2, window.innerWidth - margin - width))
    node.style.left = `${Math.round(left)}px`
    const gap = typeof hint.content === 'string' ? 8 : 4
    node.style.top = `${Math.round(anchor.bottom + gap)}px`
  }, [hint, hintTitle, hintDetail, hintActivity, attachment, collapsedWorkspaceIds, tabs, tasksOpen, menu, menuBridge, hideHint])

  const releaseCloseWidth = useCallback((): void => {
    widthAtClose.current = null
    scroller.current?.style.removeProperty('--tabs-close-width')
  }, [])

  const stopWidthAnimation = useCallback(() => {
    const animation = widthAnimation.current
    if (!animation) return
    widthAnimation.current = null
    animation.onfinish = null
    animation.cancel()
    const list = scroller.current
    if (list) {
      list.removeAttribute('data-resizing')
      markOverflow(list)
    }
  }, [])

  useLayoutEffect(() => stopWidthAnimation, [mount, activeId, visibleTabs.length, collapsedWorkspaceIds, stopWidthAnimation])

  // If the preceding tabs shrink on hover, the close button could slide under
  // the pointer that was meant to toggle the group.
  function holdGroupWidth(): void {
    const list = scroller.current
    if (!list || heldGroupWidth !== null || list.hasAttribute('data-reordering')) return
    // With only group headers visible, auto uses the responsive tab width.
    const item = tabWidthSample(list)
    setHeldGroupWidth(item ? getComputedStyle(item).width : 'auto')
  }

  function toggleGroup(workspaceId: string, event: MouseEvent<HTMLButtonElement>): void {
    const list = scroller.current
    if (list && !list.hasAttribute('data-reordering') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTogglingGroups(groups => new Set(groups).add(workspaceId))
    }
    if (list && isMouseClick(event)) {
      if (collapsed.has(workspaceId)) {
        const button = event.currentTarget
        expandingGroup.current = { button, left: button.getBoundingClientRect().left }
      }
      holdGroupWidth()
    }
    releaseCloseWidth()
    controller.toggleGroup(workspaceId)
  }

  // Keep departing tabs in the flex row only until the width transition ends.
  // A second click reverses the existing transitions from their current sizes.
  useLayoutEffect(() => {
    const list = scroller.current
    if (!list || !togglingGroups) return
    let current = true
    void Promise.allSettled(groupTransitions(list).map(animation => animation.finished)).then(() => {
      if (current) setTogglingGroups(null)
    })
    return () => { current = false }
  }, [togglingGroups, mount])

  useEffect(() => {
    if (refreshFeedback?.ok !== false) return
    const timer = window.setTimeout(() => {
      setRefreshFeedback(current => current === refreshFeedback ? null : current)
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [refreshFeedback])

  // The message hangs from the strip's end, outside the panel it would otherwise sit under.
  useLayoutEffect(() => {
    const node = errorNode.current
    const anchor = strip.current?.getBoundingClientRect()
    if (!node || !anchor) return
    node.style.top = `${Math.round(anchor.bottom + 4)}px`
    node.style.right = `${Math.round(document.documentElement.clientWidth - anchor.right + 8)}px`
  }, [visibleError])

  // A selection can paint before the host expands its group. Reveal it again
  // when its siblings appear, or a sidebar pin moves it past the viewport.
  useLayoutEffect(() => {
    const list = scroller.current
    const actions = rightActions.current
    if (!mount || !list || !actions) return
    let frame = 0
    const reveal = (): void => {
      const width = widthAtClose.current
      if (width && (width.mount !== mount.clientWidth || width.actions !== actions.offsetWidth)) releaseCloseWidth()
      if (list.hasAttribute('data-reordering')) {
        // Drag cleanup can run in another ResizeObserver callback for this same resize.
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          if (!list.hasAttribute('data-reordering')) reveal()
        })
        return
      }
      const focusedTab = list.querySelector<HTMLElement>('[data-tab-workspace]:has(:focus-visible), [data-tab-panel]:has(:focus-visible)')
      const selectedItem = isCreatingTabSelected ? creatingTab.current : selectedTabId && tabButtons.current.get(selectedTabId)?.parentElement
      const item = focusedTab ?? selectedItem
      if (item) revealTab(list, item)
      markOverflow(list)
    }
    reveal()
    let availableWidth = mount.clientWidth - actions.offsetWidth
    const observer = new ResizeObserver(() => {
      // Expanding a group can grow the list without changing the viewport.
      // Scrolling to the old active tab here would pull the group out of view.
      const nextWidth = mount.clientWidth - actions.offsetWidth
      if (nextWidth === availableWidth) {
        markOverflow(list)
        return
      }
      availableWidth = nextWidth
      stopWidthAnimation()
      reveal()
    })
    observer.observe(list)
    observer.observe(mount)
    observer.observe(actions)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [selectedTabId, selectedInCollapsedGroup, selectedSession?.pinned, groupPins, isCreatingTabSelected, mount, attachment, releaseCloseWidth, stopWidthAnimation])

  // Hover can change the scrollable width without resizing the viewport.
  useLayoutEffect(() => {
    const list = scroller.current
    if (!list) return
    const observer = new ResizeObserver(() => markOverflow(list))
    for (const group of list.querySelectorAll('[data-workspace-id]')) observer.observe(group)
    return () => observer.disconnect()
  }, [mount, tabs, creatingWorkspace])

  useEffect(() => {
    const list = scroller.current
    const bar = strip.current
    if (!list || !bar) {
      setHeldGroupWidth(null)
      return
    }
    let groupResizeTimer: number | undefined
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const cancelGroupResize = () => {
      window.clearTimeout(groupResizeTimer)
      groupResizeTimer = undefined
    }
    const releaseGroupWidth = () => {
      groupResizeTimer = undefined
      const item = tabWidthSample(list)
      if (!item || reducedMotion.matches || list.hasAttribute('data-reordering')) {
        setHeldGroupWidth(null)
        return
      }
      // Measure the real flex result before painting, then interpolate the shared
      // tab width. Interpolating flex-shrink itself snaps when many tabs are open.
      const from = getComputedStyle(item).width
      const scrollLeft = list.scrollLeft
      list.style.removeProperty('--tabs-group-flex')
      const to = getComputedStyle(item).width
      if (from !== to) {
        const property = '--dsh-tab-bar-release-width'
        list.setAttribute('data-resizing', '')
        const animation = list.animate([{ [property]: from }, { [property]: to }], {
          duration: 220, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'both',
        })
        widthAnimation.current = animation
        animation.onfinish = stopWidthAnimation
        // Measuring the narrower layout can temporarily clamp the scroll position.
        list.scrollLeft = scrollLeft
      }
      // Anchored previews must measure the animated layout, not the sampled end width.
      setHeldGroupWidth(null)
    }
    const leaveBar = () => {
      if (!list.hasAttribute('data-reordering')) releaseCloseWidth()
      if (groupResizeTimer !== undefined || !list.style.getPropertyValue('--tabs-group-flex')) return
      groupResizeTimer = window.setTimeout(releaseGroupWidth, 300)
    }
    // Native pointerleave follows the physical bar, including when the pointer
    // moves into a workspace preview that React portals outside the bar.
    const leave = (event: PointerEvent) => { if (event.pointerType === 'mouse') leaveBar() }
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      cancelGroupResize()
      if (!widthAnimation.current) return
      const item = tabWidthSample(list)
      if (item) {
        const width = getComputedStyle(item).width
        flushSync(() => setHeldGroupWidth(width))
      }
      stopWidthAnimation()
    }
    const measure = () => {
      markOverflow(list)
      hideHint()
    }
    const wheel = (event: WheelEvent) => {
      if (list.hasAttribute('data-reordering')) return
      if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.deltaX || !event.deltaY) return
      const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? list.clientWidth : 1
      const target = Math.max(0, Math.min(list.scrollWidth - list.clientWidth, list.scrollLeft + event.deltaY * step))
      if (Math.abs(target - list.scrollLeft) < 0.5) return
      event.preventDefault()
      list.scrollLeft = target
    }
    list.addEventListener('scroll', measure, { passive: true })
    list.addEventListener('wheel', wheel, { passive: false })
    bar.addEventListener('pointerleave', leave)
    bar.addEventListener('pointerenter', enter)
    reducedMotion.addEventListener('change', stopWidthAnimation)
    window.addEventListener('blur', releaseCloseWidth)
    return () => {
      cancelGroupResize()
      list.removeEventListener('scroll', measure)
      list.removeEventListener('wheel', wheel)
      bar.removeEventListener('pointerleave', leave)
      bar.removeEventListener('pointerenter', enter)
      reducedMotion.removeEventListener('change', stopWidthAnimation)
      window.removeEventListener('blur', releaseCloseWidth)
    }
  }, [mount, hideHint, releaseCloseWidth, stopWidthAnimation])

  useLayoutEffect(() => {
    const list = scroller.current
    const anchor = expandingGroup.current
    expandingGroup.current = null
    if (list) {
      if (anchor && list.contains(anchor.button)) {
        list.scrollLeft += anchor.button.getBoundingClientRect().left - anchor.left
      }
      markOverflow(list)
    }
    if (pendingFocus.current === null || !mount) return
    // The host can replace the main panel when the active tab changes. The portal
    // seat is reattached by its MutationObserver before the next paint.
    const frame = requestAnimationFrame(() => {
      const id = pendingFocus.current
      pendingFocus.current = null
      if (id === null) return
      if (document.activeElement !== document.body && !mount.contains(document.activeElement)) return
      const button = tabButtons.current.get(id) ?? createButton.current
      button?.focus({ preventScroll: true })
      if (id && scroller.current && button?.parentElement) revealTab(scroller.current, button.parentElement)
    })
    return () => cancelAnimationFrame(frame)
  }, [tabs, panelTabs, closedBehindCreation, activeId, collapsedWorkspaceIds, togglingGroups, heldGroupWidth, mount, attachment, error])

  useLayoutEffect(() => {
    const pending = workspaceLanding.current
    const list = scroller.current
    if (!pending || !mount || !list?.isConnected || !tabs.some(tab => pending.moved.has(tab.id))) return
    workspaceLanding.current = null
    for (const animation of workspaceAnimations.current) animation.cancel()
    workspaceAnimations.current = []
    if (list.hasAttribute('data-reordering') || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const arrivals = new Map<HTMLElement, number>()
    for (const [id, left] of pending.moved) {
      const item = tabButtons.current.get(id)?.parentElement
      if (item) arrivals.set(item, left)
    }
    for (const item of Array.from(list.children)) {
      if (!(item instanceof HTMLElement)) continue
      const arrival = arrivals.get(item)
      const before = arrival ?? pending.previous.get(item)
      if (before === undefined) continue
      const distance = before - item.getBoundingClientRect().left
      const animation = animateTabLanding(item, distance, arrival !== undefined, 240)
      if (animation) workspaceAnimations.current.push(animation)
    }
  }, [tabs, mount, attachment])

  async function selectPanelAfterPaint(id: string | null, closingId?: NavigationTab['id']): Promise<void> {
    const signal = controller.beginPanelNavigation()
    panelNavigation.current = signal
    setPendingPanel({ id, signal })
    try {
      await afterPaint()
      const interrupted = signal.aborted || !mounted.current
      if (!interrupted) controller.selectPanel(id)
      if (closingId !== undefined) {
        // A subsequent sidebar selection can reopen the page that was being closed.
        const current = controller.getSnapshot()
        const newerPanel = panelNavigation.current !== signal && panelNavigation.current?.aborted === false
        const newerTabRequest = newerPanel || current.pendingPanelId !== undefined || current.pendingSelectionId !== undefined || current.foregroundCreation !== null
        navigation.remove(closingId, interrupted && !newerTabRequest)
      }
    } finally {
      setPendingPanel(current => current?.signal === signal ? null : current)
    }
  }

  useLayoutEffect(() => {
    if (closedBehindCreation === null) return
    if (activePanel?.id === closedBehindCreation) {
      // The host still uses this panel underneath the new tab. Let the user’s
      // latest selection finish before closing its host page.
      if (snapshot.foregroundCreation !== null || snapshot.pendingSelectionId !== undefined || snapshot.pendingPanelId !== undefined || (pendingPanel && !pendingPanel.signal.aborted)) return
      if (creatingWorkspace !== null) {
        // The sidebar selected this same panel while creation continued in the background.
        setClosedBehindCreation(null)
        return
      }
      // Creation failed while this panel was still displayed. Finish the close
      // by selecting the next open panel, or the original session.
      const index = panelTabs.indexOf(activePanel)
      const neighbor = panelTabs[index + 1] ?? panelTabs[index - 1]
      try { controller.selectPanel(neighbor?.id ?? conversationPanel) } catch {
        setClosedBehindCreation(null)
        setError('error.close')
        return
      }
    }
    navigation.remove(closedBehindCreation)
    setClosedBehindCreation(null)
  }, [closedBehindCreation, activePanel, snapshot.foregroundCreation, snapshot.pendingSelectionId, snapshot.pendingPanelId, pendingPanel, creatingWorkspace, panelTabs, conversationPanel, controller, navigation])

  const open = async (id: string, fromFork?: string): Promise<void> => {
    setError(null)
    hideHint()
    if (activeId === id && controller.getSnapshot().foregroundCreation == null) return
    const panel = displayedPanels.find(tab => tab.id === id)?.panel
    if ((panel || activePanel) && tabButtons.current.get(id)?.matches(':focus-visible')) pendingFocus.current = id
    try {
      if (panel) await selectPanelAfterPaint(panel.id)
      else if (activePanel && sessionId === id && snapshot.pendingSelectionId === undefined) await selectPanelAfterPaint(null)
      else await controller.openAfterPaint(id, afterPaint, fromFork)
    } catch {
      pendingFocus.current = null
      setError('error.open')
    }
  }

  async function setPinned(id: string, pinned: boolean): Promise<void> {
    hideHint()
    releaseCloseWidth()
    setError(null)
    try { await controller.setPinned(id, pinned) }
    catch { setError('error.pin') }
  }

  const refresh = async (id: string): Promise<void> => {
    if (refreshing.has(id) || !controller.canRefresh(id)) return
    hideHint()
    setError(null)
    setRefreshFeedback(null)
    setRefreshing(ids => new Set(ids).add(id))
    let ok = false
    try {
      await controller.refresh(id)
      ok = true
    } catch {
      // A failed refresh is shown only while its conversation is selected.
    } finally {
      if (activeTab.current === id && controller.getSnapshot().activeId === id) {
        setRefreshFeedback({ id, ok, sequence: ++refreshToastSequence.current })
      }
      setRefreshing(ids => {
        const remaining = new Set(ids)
        remaining.delete(id)
        return remaining
      })
    }
  }

  function closeSessions(target: { tabId: string } | { workspaceId: string }, restoreFocus: boolean): Promise<void> {
    const selectedPanel = displayedPanels.find(panel => panel.id === selectedTabId)
    const remaining = (selectedPanel ?? displayedPanels[0])?.panel?.id ?? null
    const closed = 'tabId' in target
      ? controller.closeAfterPaint(target.tabId, afterPaint, remaining)
      : controller.closeGroupAfterPaint(target.workspaceId, afterPaint, remaining)
    if (restoreFocus) {
      const current = controller.getSnapshot()
      pendingFocus.current = current.pendingPanelId ? 'panel:' + current.pendingPanelId : selectedPanel?.id ?? current.activeId ?? ''
    }
    return closed
  }

  const closeGroup = async (workspaceId: string): Promise<void> => {
    // Keep focus in the editor or another group unless its control is going away.
    const focused = document.activeElement?.closest<HTMLElement>('[data-workspace-id], [data-tab-workspace]')
    const restoreFocus = !!focused && !!scroller.current?.contains(focused)
      && (focused.dataset.workspaceId ?? focused.dataset.tabWorkspace) === workspaceId
    hideHint()
    releaseCloseWidth()
    setError(null)
    try {
      await closeSessions({ workspaceId }, restoreFocus)
    } catch {
      pendingFocus.current = restoreFocus ? selectedTabId ?? '' : null
      setError('error.close')
    }
  }

  const close = async (id: string, index: number, mouse = false): Promise<void> => {
    setError(null)
    const item = tabButtons.current.get(id)?.parentElement
    const tab = visibleTabs[index]
    if (!tab || tab.id !== id) return
    const next = visibleTabs[index + 1]
    // Keep the next close button beneath a stationary pointer until it leaves
    // the strip. Flex would otherwise expand the survivors after each close.
    if (mouse && next && next.workspaceId === tab.workspaceId && Boolean(next.panel) === Boolean(tab.panel) && item && mount && scroller.current) {
      const sample = tabWidthSample(scroller.current) ?? item
      scroller.current.style.setProperty('--tabs-close-width', getComputedStyle(sample).width)
      widthAtClose.current = { mount: mount.clientWidth, actions: rightActions.current?.offsetWidth ?? 0 }
    } else {
      releaseCloseWidth()
    }
    // Closing a background tab must leave the caret in the draft being edited.
    const restoreFocus = item?.contains(document.activeElement) || visibleTabs.length === 1
    try {
      if (tab.panel) {
        if (tab.panel.id === activePanel?.id && controller.getSnapshot().foregroundCreation !== null) {
          if (restoreFocus) pendingFocus.current = ''
          setClosedBehindCreation(tab.panel.id)
        } else if (id === selectedTabId) {
          const previous = visibleTabs[index - 1]
          const neighbor = next?.panel ? next : previous?.panel ? previous : null
          if (restoreFocus) pendingFocus.current = neighbor?.id ?? sessionId ?? ''
          const closingId = tab.panel.id
          setClosingPanels(current => [...current, closingId])
          try {
            await selectPanelAfterPaint(neighbor?.panel?.id ?? conversationPanel, closingId)
          } finally {
            setClosingPanels(current => current.filter(value => value !== closingId))
          }
        } else {
          if (restoreFocus) pendingFocus.current = selectedTabId ?? ''
          navigation.remove(tab.panel.id)
        }
      } else {
        await closeSessions({ tabId: id }, restoreFocus)
      }
    } catch {
      releaseCloseWidth()
      pendingFocus.current = restoreFocus ? id : null
      setError('error.close')
    }
  }

  useEffect(() => {
    if (menu && !tabs.some(tab => tab.id === menu.tabId)) setMenu(null)
  }, [menu, tabs])

  const openMenu = (event: MouseEvent<HTMLElement>, id: string, title: string): void => {
    event.preventDefault()
    event.stopPropagation()
    hideHint()
    const native = event.nativeEvent
    const keyboard = 'pointerType' in native && native.pointerType === ''
    const anchor = keyboard ? event.currentTarget.getBoundingClientRect() : new DOMRect(event.clientX, event.clientY, 0, 0)
    if (menuBridge.open(id, title, { x: anchor.left, y: anchor.bottom })) {
      setMenu(null)
      return
    }
    const focused = document.activeElement
    const returnFocus = focused instanceof HTMLElement && focused !== document.body && !strip.current?.contains(focused)
      && !focused.closest('[role="menu"]') ? focused : tabButtons.current.get(id)
    setMenu({ tabId: id, anchor, returnFocus: returnFocus ?? null })
  }

  // Escape and a chosen item leave focus inside the closing menu; send it back.
  const dismissMenu = (): void => {
    if (!menu) return
    setMenu(null)
    const focused = document.activeElement
    if (focused && focused !== document.body && !focused.closest('[role="menu"]')) return
    if (menu.returnFocus?.isConnected) menu.returnFocus.focus({ preventScroll: true })
  }

  const closeToRight = async (id: string, sameGroup: boolean): Promise<void> => {
    releaseCloseWidth()
    setError(null)
    try { await controller.closeToRightAfterPaint(id, sameGroup, afterPaint) } catch { setError('error.close') }
  }

  const tabMenuActions = (id: string, fallback = false): TabMenuAction[] => {
    const { tabs: current, restoringTabIds } = controller.getSnapshot()
    const index = current.findIndex(tab => tab.id === id)
    const tab = current[index]
    if (!tab) return []
    const right = current.slice(index + 1).filter(tab => canBulkClose(tab) && !restoringTabIds?.has(tab.id))
    const actions: TabMenuAction[] = [
      {
        id: 'close-right', label: t('menu.closeRight'), disabled: !right.length, separatorBefore: true,
        run: () => closeToRight(id, false),
      },
      {
        id: 'close-right-in-group', label: t('menu.closeRightInGroup'),
        disabled: !tab.workspaceId || !right.some(other => other.workspaceId === tab.workspaceId),
        run: () => closeToRight(id, true),
      },
    ]
    const parent = tab.forkSource
    if (parent) actions.unshift({
      id: 'open-source', label: t('tab.returnToSource'), separatorBefore: true,
      run: () => open(parent.id, id),
    })
    // The shared session menu already owns the pin command and its grants.
    if (fallback && controller.pinAccess(id, !tab.pinned).getSnapshot()) actions.unshift({
      id: 'toggle-pin', label: t(tab.pinned ? 'tabs.unpin' : 'tabs.pin'), disabled: tab.pinPending,
      run: () => setPinned(id, !tab.pinned),
    })
    return actions
  }
  useLayoutEffect(() => {
    menuBridge.provide({ source: controller, resolve: tabMenuActions })
    return () => menuBridge.provide(undefined)
  })

  const create = async (workspaceId?: string): Promise<void> => {
    if (controller.getSnapshot().creatingWorkspace != null) return
    hideHint()
    releaseCloseWidth()
    setError(null)
    try {
      await controller.create(workspaceId, afterPaint)
    } catch { setError('error.create') }
  }

  const navigate = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (event.defaultPrevented || event.metaKey || event.altKey) return
    if (event.ctrlKey) {
      const tab = visibleTabs[index]!
      // Chrome exposes these moves when a tab has keyboard focus.
      const previous = event.shiftKey ? 'PageUp' : 'ArrowLeft'
      const next = event.shiftKey ? 'PageDown' : 'ArrowRight'
      if (event.key !== previous && event.key !== next) return
      event.preventDefault()
      event.stopPropagation()
      const to = index + (event.key === previous ? -1 : 1)
      const neighbor = visibleTabs[to]
      if (!neighbor || neighbor.workspaceId !== tab.workspaceId || neighbor.pinned !== tab.pinned
        || Boolean(neighbor.panel) !== Boolean(tab.panel)) return
      pendingFocus.current = tab.id
      if (tab.panel && neighbor.panel) navigation.move(tab.panel.id, neighbor.panel.id)
      else controller.move(tab.id, allTabs.indexOf(neighbor))
      return
    }
    if (event.shiftKey) return
    let target: number
    switch (event.key) {
      case 'ArrowDown':
        if (!visibleTabs[index]?.forkSource || tasksOpen || menu || menuBridge.isOpen()) return
        event.preventDefault()
        event.stopPropagation()
        window.clearTimeout(hintTimer.current)
        flushSync(() => setHint({ anchor: event.currentTarget, content: visibleTabs[index]!, keyboard: true }))
        hintNode.current?.querySelector('button')?.focus({ preventScroll: true })
        return
      case 'ArrowLeft': target = (index + visibleTabs.length - 1) % visibleTabs.length; break
      case 'ArrowRight': target = (index + 1) % visibleTabs.length; break
      case 'Home': target = 0; break
      case 'End': target = visibleTabs.length - 1; break
      case 'Delete':
        event.preventDefault()
        event.stopPropagation()
        close(visibleTabs[index]!.id, index)
        return
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    // Manual activation: Enter or Space opens the focused tab, so passing over
    // tabs does not load each session on the way.
    const button = tabButtons.current.get(visibleTabs[target]!.id)
    button?.focus({ preventScroll: true })
    if (button?.parentElement && scroller.current) revealTab(scroller.current, button.parentElement)
  }

  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, tab: StripTab): void => {
    const list = scroller.current
    const item = event.currentTarget.parentElement
    if (!list || !item || !event.isPrimary || event.button !== 0 || event.pointerType === 'touch') return
    if (togglingGroups) {
      // Keep this click on the pressed tab while settling the row for drag measurements.
      try { event.currentTarget.setPointerCapture(event.pointerId) } catch { return }
      for (const transition of groupTransitions(list)) transition.finish()
      flushSync(() => setTogglingGroups(null))
    }
    stopDrag.current?.()
    for (const animation of workspaceAnimations.current) animation.cancel()
    workspaceAnimations.current = []
    const panel = tab.panel
    stopDrag.current = startTabPointerDrag(event.nativeEvent, list, item, {
      onStart: releaseCloseWidth,
      workspaceAt: !panel && controller.canMoveBlank(tab.id) ? (x, y, railItem) => {
        const hit = railItem ?? document.elementFromPoint(x, y)
        const group = hit?.closest<HTMLElement>('[data-workspace-id], [data-tab-workspace]')
        const target = group && list.contains(group)
          ? { id: group.dataset.workspaceId ?? group.dataset.tabWorkspace, element: group }
          : sidebarWorkspaceDrop(hit)
        if (target?.id && controller.canMoveBlank(tab.id, target.id)) return { id: target.id, element: target.element }
      } : undefined,
      onWorkspaceCommit(workspace, releaseLeft, beforeId, clearPreview) {
        setError(null)
        let arrivalId: string | undefined
        return controller.moveBlank(tab.id, workspace, targetId => {
          const rail = scroller.current
          if (rail && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            workspaceLanding.current ??= {
              previous: new Map(Array.from(rail.isConnected ? rail.children : [], node => [node, node.getBoundingClientRect().left])),
              moved: new Map(),
            }
            workspaceLanding.current.moved.set(targetId, releaseLeft)
            arrivalId = targetId
          }
          clearPreview()
        }, beforeId).catch(() => {
          if (arrivalId) {
            workspaceLanding.current?.moved.delete(arrivalId)
            if (!workspaceLanding.current?.moved.size) workspaceLanding.current = null
          }
          setError('error.moveWorkspace')
        })
      },
      onCommit(toIndex) {
        // The drop animation measures the new DOM order before the next paint.
        if (panel) {
          const target = panelTabs[toIndex]
          if (target) flushSync(() => navigation.move(panel.id, target.id))
          return
        }
        const current = controller.getSnapshot().tabs
        const target = tabs.filter(candidate => candidate.workspaceId === tab.workspaceId && candidate.pinned === tab.pinned)[toIndex]
        const index = target ? current.findIndex(candidate => candidate.id === target.id) : -1
        if (index < 0) return
        flushSync(() => {
          controller.move(tab.id, index)
          open(tab.id)
        })
      },
    })
  }

  if (!mount) return null
  const visibleIndices = new Map(visibleTabs.map((tab, index) => [tab.id, index]))
  const focusable = (focusedId !== null && visibleIndices.has(focusedId) ? focusedId : null)
    ?? selectedTabId ?? visibleTabs[0]?.id
  const menuActions = menu ? tabMenuActions(menu.tabId, true) : []
  const menuItems: MenuItem[] | null = menuActions.length
    ? menuActions.map(({ id, label, disabled }) => ({ id, label, ...(disabled && { disabled }) }))
    : null
  const groups = new Map<string, SessionTab[]>()
  for (const tab of tabs) {
    const group = groups.get(tab.workspaceId)
    if (group) group.push(tab)
    else groups.set(tab.workspaceId, [tab])
  }
  // A pending first tab belongs in host order even if it reused an earlier color.
  const groupIds = creatingWorkspace == null || groups.has(creatingWorkspace) ? [...groups.keys()]
    : workspaceOrderWithPending(groups.keys(), [creatingWorkspace], workspacesById.keys())

  function workspaceStyle(id: string): CSSProperties | undefined {
    const slot = workspaceColorSlots.get(id)
    if (slot === undefined) return
    return {
      '--workspace-color': workspaceColor(slot), '--workspace-line': workspaceLine(slot), '--workspace-ink': workspaceInk(slot),
    } as CSSProperties
  }

  function groupMotion(id: string, selected: boolean) {
    if (selected || !togglingGroups?.has(id)) return
    return collapsed.has(id) ? 'out' : 'in'
  }

  function renderTab(tab: StripTab, name: string, groupStyle?: CSSProperties) {
    const active = selectedTabId === tab.id
    const motion = groupMotion(tab.workspaceId, active)
    const index = visibleIndices.get(tab.id) ?? -1
    if (index < 0 && motion !== 'out') return null
    const title = tabTitle(tab)
    const details = tab.panel ? undefined : hintProps(tab)
    const accessibleTitle = tab.panel ? title : `${title} · ${name}`
    const closeLabel = `${t('tab.close')} · ${accessibleTitle}`
    const reloading = refreshing.has(tab.id)
    const running = tab.running || tab.subagentRunning
    const showRefresh = active && !tab.panel && !tab.pendingInteraction && !running && (reloading || snapshot.refreshableId === tab.id)
    const refreshLabel = t(reloading ? 'tab.refreshing' : 'tab.refresh')
    const state = tabState(tab)
    const group = state && taskGroup(state)
    const label = [accessibleTitle, forkLabel(tab), tab.pinned && t('tabs.pinned'), state && t(statusLabels[state])].filter(Boolean).join(' · ')
    return (
      <div className={css.item} role="presentation" key={tab.id} style={groupStyle}
        ref={node => { if (node) node.inert = motion === 'out' }}
        data-group-motion={motion} aria-hidden={motion === 'out' || undefined}
        data-grouped={Boolean(tab.workspaceId) || undefined}
        data-tab-workspace={tab.panel ? undefined : tab.workspaceId}
        data-tab-panel={tab.panel?.id}
        data-pinned={tab.pinned}
        data-active={active || undefined} data-running={running || undefined} data-unread={tab.unread}
        onMouseDown={event => { if (event.button === 1) event.preventDefault() }}
        onContextMenu={tab.panel ? undefined : event => openMenu(event, tab.id, title)}
        onAuxClick={event => {
          if (event.button !== 1) return
          event.preventDefault()
          event.stopPropagation()
          close(tab.id, index, isMouseClick(event))
        }}
      >
        {active && <TabSurface grouped={Boolean(tab.workspaceId)} />}
        <button
          ref={node => { if (node && index >= 0) tabButtons.current.set(tab.id, node); else tabButtons.current.delete(tab.id) }}
          className={css.tab} type="button" role="tab" aria-selected={active}
          data-dsh-tab-bar="tab" data-session-id={tab.panel ? undefined : tab.id} data-panel-id={tab.panel?.id}
          tabIndex={tab.id === focusable ? 0 : -1} title={tab.panel ? title : undefined} aria-label={label}
          aria-description={tab.id === hintedTab?.id ? hintActivity : undefined}
          aria-posinset={creatingWorkspace == null && index >= 0 ? index + 1 : undefined} aria-setsize={creatingWorkspace == null ? visibleTabs.length : undefined}
          aria-keyshortcuts={tab.forkSource ? tabShortcuts + ' ArrowDown' : tabShortcuts}
          {...details}
          onPointerDown={event => { hideHint(); startDrag(event, tab) }}
          onFocus={event => { setFocusedId(tab.id); details?.onFocus?.(event) }}
          onClick={() => open(tab.id)} onKeyDown={e => navigate(e, index)}
        >
          {tab.panel ? <NavigationIcon title={title} active={active} /> : tab.pinned ? (
            <PinIcon className={css.tabPin} />
          ) : group === 'pending' || group === 'running' ? (
            <span className={css.status} data-dsh-tab-bar={group === 'running' ? 'running' : undefined}>
              <StateDot state={taskDotStates[group]} />
            </span>
          ) : (
            <ConversationIcon fork={!!tab.forkSource} />
          )}
          <span className={css.tabCaption}>
            {group && (tab.pinned || group === 'done' || group === 'failed') &&
              <StateDot className={css.unread} state={taskDotStates[group]} />}
            {tab.panel ? <span className={css.title}>{title}</span> : <FadingLabel className={css.title}>{title}</FadingLabel>}
          </span>
        </button>
        {showRefresh && (
          <button
            className={css.refresh} type="button"
            aria-label={`${refreshLabel} · ${accessibleTitle}`} aria-disabled={reloading || undefined}
            data-dsh-tab-bar="refresh" data-session-id={tab.id} data-refreshing={reloading || undefined}
            tabIndex={tab.id === focusable ? 0 : -1}
            {...hintProps(refreshLabel)}
            onMouseDown={event => { if (event.button === 0) event.preventDefault() }}
            onClick={() => { void refresh(tab.id) }}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M13 7a5.1 5.1 0 1 0-.65 4M13 3.5V7H9.5" /></svg>
          </button>
        )}
        <button
          className={css.close} type="button" title={closeLabel} aria-label={closeLabel}
          data-dsh-tab-bar="close" data-session-id={tab.panel ? undefined : tab.id} data-panel-id={tab.panel?.id}
          tabIndex={tab.id === focusable ? 0 : -1}
          onMouseDown={event => { if (event.button === 0) event.preventDefault() }}
          onClick={event => close(tab.id, index, isMouseClick(event))}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
        </button>
      </div>
    )
  }

  return <>{createPortal(
    <div ref={strip} className={css.strip} data-dsh-tab-bar="strip" data-window-drag=""
      style={groupIds[0] ? workspaceStyle(groupIds[0]) : undefined}
      onKeyDownCapture={releaseCloseWidth}
    >
      <div ref={scroller} className={css.list} role="tablist" aria-label={t('tabs.label')}
        style={heldGroupWidth !== null ? {
          '--tabs-group-flex': `0 0 ${heldGroupWidth}`,
          '--tabs-fold-width': heldGroupWidth === 'auto' ? undefined : heldGroupWidth,
        } as CSSProperties : undefined}
        onBlur={event => {
          // Coming back into the strip lands on the selected tab again.
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setFocusedId(null)
        }}
      >
        {groupIds.map((workspaceId, index) => {
          const members = groups.get(workspaceId) ?? []
          const name = workspaceName(workspaceId)
          const workspace = workspacesById.get(workspaceId)
          const groupStyle = workspaceId ? workspaceStyle(workspaceId) : undefined
          const creationMotion = groupMotion(workspaceId, isCreatingTabSelected)
          const compact = collapsed.has(workspaceId) && Boolean(groupIds[index + 1])
            && !(isCreatingTabSelected && creatingWorkspace === workspaceId)
            && !members.some(tab => tab.id === selectedTabId)
          return <Fragment key={workspaceId}>
            {workspaceId && <div className={css.groupControls} style={groupStyle} role="presentation"
              data-workspace-id={workspaceId} data-compact={compact || undefined}>
              <WorkspaceGroup workspaceId={workspaceId} name={name} path={workspace?.path} openTabs={members}
                creating={creatingWorkspace != null}
                contextMenu={contextMenu} isContextMenuOpen={() => tasksOpen || menuBridge.isOpen()}
                collapsed={collapsed.has(workspaceId)} activeId={selectedTabId === sessionId ? sessionId : null}
                previewOpen={!tasksOpen && previewWorkspaceId === workspaceId} setPreviewOpen={setPreviewWorkspaceId}
                controller={controller} t={t} onOpen={open} onCreate={create} onCloseGroup={closeGroup}
                onHover={holdGroupWidth} onToggle={event => toggleGroup(workspaceId, event)} />
            </div>}
            {members.map(tab => renderTab(tab, name, groupStyle))}
            {creatingWorkspace === workspaceId && (isCreatingTabSelected || !collapsed.has(workspaceId) || creationMotion === 'out') &&
              <div ref={creatingTab} className={css.item} style={groupStyle} role="presentation"
                data-group-motion={creationMotion} aria-hidden={creationMotion === 'out' || undefined}
                data-dsh-tab-bar="creating" data-grouped={Boolean(workspaceId) || undefined} data-active={isCreatingTabSelected || undefined}>
                {isCreatingTabSelected && <TabSurface grouped={Boolean(workspaceId)} />}
                <span className={css.tab} role="tab" aria-selected={isCreatingTabSelected} aria-disabled="true" aria-busy="true">
                  <StateDot state="ongoing" /><span className={css.tabCaption}><FadingLabel className={css.title}>{t('tab.untitled')}</FadingLabel></span>
                </span>
            </div>}
          </Fragment>
        })}
        {displayedPanels.map(tab => renderTab(tab, ''))}
      </div>
      {showCreateButton && (
        <button
          ref={createButton} className={css.add} type="button"
          aria-disabled={creatingWorkspace != null || undefined}
          aria-label={t('tab.create')} data-dsh-tab-bar="new" onClick={() => void create()}
          {...hintProps(t('tab.create'))}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" /></svg>
        </button>
      )}
      <div ref={rightActions} className={css.rightActions}>
        {showTasks && <TaskCenter
          tabs={tabs} restoring={!!restoringTabIds?.size} activeId={selectedTabId}
          controller={controller} hint={hintProps(t('tasks.title'))} hideHint={hideHint}
          workspaceName={workspaceName} t={t} open={tasksOpen} setOpen={setTasksOpen}
          onShow={() => { hideHint(); setPreviewWorkspaceId(null); setMenu(null) }}
          onSelect={id => {
            const current = controller.getSnapshot()
            if (!current.tabs.some(tab => tab.id === id) || current.restoringTabIds?.has(id)) {
              setError('error.open')
              return
            }
            if (id === selectedTabId) tabButtons.current.get(id)?.focus()
            else {
              pendingFocus.current = id
              void open(id)
            }
          }}
        />}
        {updateLabel && <a className={css.update} data-dsh-tab-bar="update"
          href={npmPluginUrl} target="_blank" rel="noopener noreferrer"
          aria-label={updateLabel} title={updateLabel}
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            if (updates.openDetails()) event.preventDefault()
          }}>
          <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 12.5v-9m-3.5 3.5L8 3.5 11.5 7" /></svg>
          <span className={css.updateText}>{t('update.available')}</span>
        </a>}
        <AboutButton t={t} hint={hintProps(t('about.open'))} hideHint={hideHint} installer={installer} />
      </div>
    </div>,
    mount,
  )}
  {snapshot.foregroundCreation != null && mount.parentElement && createPortal(
    <CreationOverlay mount={mount} showPage={showCreationLoadingPage} message={t('tab.creatingPage')} />,
    mount.parentElement,
  )}
  {visibleError && createPortal(
    <span ref={errorNode} className={css.error} role="alert" data-dsh-tab-bar="error">{t(visibleError)}</span>,
    document.body,
  )}
  {refreshToast !== null && (
    <Toast key={refreshToast.sequence} anchor={strip.current} text={t('toast.refreshDone')} holdMs={1800} onDone={dismissRefreshToast}
      icon={<svg className={css.refreshToastIcon} width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <circle cx="9" cy="9" r="9" fill="currentColor" fillOpacity=".15" />
        <path d="m5 9 2.6 2.6L13 6.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>}
    />
  )}
  {hintTitle && createPortal(
    <div ref={hintNode} className={hintedTab ? `${css.hint} ${css.tabHint}` : css.hint}
      aria-hidden={source ? undefined : true} data-dsh-tab-bar="tooltip" data-fork-source={source?.id}
      onPointerEnter={() => window.clearTimeout(hintTimer.current)} onPointerLeave={leaveHint}>
      <div>{hintTitle}</div>
      <HintRow icon="workspace" text={hintDetail} />
      {hintedTab && <HintRow icon="fork" text={forkLabel(hintedTab)} />}
      <HintRow icon="activity" text={hintActivity} />
      {source && hintedTab && <button type="button" className={css.returnToSource} data-dsh-tab-bar="return-to-source"
        onMouseDown={event => event.preventDefault()} onBlur={hideHint}
        onKeyDown={event => {
          if (event.key !== 'Escape' && event.key !== 'ArrowUp' && event.key !== 'Tab') return
          // Continue forward tab navigation from the anchor, not the end of the portal.
          if (event.key !== 'Tab' || event.shiftKey) event.preventDefault()
          event.stopPropagation()
          hint?.anchor.focus({ preventScroll: true })
          hideHint()
        }}
        onClick={event => {
          if (event.detail === 0) {
            if (activeId === source.id) tabButtons.current.get(source.id)?.focus({ preventScroll: true })
            else pendingFocus.current = source.id
          }
          void open(source.id, hintedTab.id)
        }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.5 2.5 2 6l3.5 3.5M2 6h8a4 4 0 0 1 0 8H8" /></svg>
        {t('tab.returnToSource')}
      </button>}
    </div>,
    document.body,
  )}
  {menuItems && createPortal(
    <div className={css.menuAnchor} data-dsh-tab-bar="menu">
      <Menu open portal autoFocus dense anchor={null} items={menuItems} getAnchorRect={getMenuAnchor}
        onClose={dismissMenu}
        onSelect={id => {
          const action = menuActions.find(candidate => candidate.id === id)
          dismissMenu()
          action?.run()
        }}
      />
    </div>,
    document.body,
  )}
  </>
}
