/** Bridges the tab strip to the 0.2 shared context menu, whose session items match the sidebar's. */
import type { TabController } from './controller.ts'

const SOURCE = 'dsh-tab-bar'

interface RowChild {
  readonly tagName: string
  readonly textContent: string | null
  querySelector(selector: string): unknown
}

/** Visible label of one menu row, skipping its icon and shortcut keycaps. */
export function menuRowLabel(button: { readonly children: Iterable<RowChild> }): string {
  for (const child of button.children) {
    if (child.tagName !== 'SPAN') continue
    if (child.querySelector('svg, kbd')) continue
    const text = child.textContent?.trim()
    if (text) return text
  }
  return ''
}

interface TabFork {
  translate(key: string): string
  allowed(sessionId: string): boolean
  create(sessionId: string): Promise<string>
  open(sessionId: string, forkedFrom?: string): void
  isArchived(sessionId: string): boolean
}

/** Only tab-originated commands need the strip's pending pin and fork placement logic. */
function listenForTabAction(
  sourceId: string, options: TabMenuOptions, menus: HostContextMenus, lifetime: AbortSignal,
): () => void {
  if (typeof document === 'undefined') return () => {}
  const opener = document.activeElement
  const select = (event: MouseEvent): void => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[role="menuitem"]') : null
    const menu = button?.closest('[role="menu"]')
    if (!button || !menu?.hasAttribute('data-context-menu') || button.disabled
      || button.getAttribute('aria-disabled') === 'true' || button.closest('[hidden], [inert]')) return
    const label = menuRowLabel(button)
    const { fork, pin } = options
    const pinning = pin && label === pin.translate('menu.pinSession')
    if (pinning) {
      if (!pin.controller.pinAccess(sourceId, true).getSnapshot()) return
    } else if (!fork || label !== fork.translate('menu.fork') || !fork.allowed(sourceId)) return
    const glyph = pinning ? 'dsw-icon-pin-outline-regular' : 'dsw-icon-branch-outline-regular'
    // The host omits action IDs from the DOM. Leave ambiguous or extension-owned rows to their owners.
    const candidates = [...menu.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')].filter(row => {
      if (menuRowLabel(row) !== label || row.hasAttribute('aria-haspopup') || row.closest('[data-slot="contextMenu.content"]')) return false
      const icon = row.querySelector('[data-slot="contextMenu.icon"]')
      if (!icon?.querySelector(`svg[data-icon="${glyph}"]`)) return false
      const owner = icon.getAttribute('data-plugin') // Older renderers omit the owner attribute.
      return owner === null || owner === '@deepseek-ai/dsh-client-ui-workspace'
    })
    if (candidates.length !== 1 || candidates[0] !== button) return
    // Pointer and keyboard selection both dispatch click. Call the host exactly once.
    event.preventDefault()
    event.stopPropagation()
    menus.close()
    if (opener instanceof HTMLElement && opener.isConnected && menu.contains(document.activeElement)) {
      opener.focus({ preventScroll: true })
    }
    if (pinning) {
      // DSH's menu discards the request promise. Track it through the same workspace
      // API as the sidebar so bulk close can protect the tab until the feed catches up.
      void pin.controller.setPinned(sourceId, true).catch(() => {
        if (!lifetime.aborted) menus.notify(pin.translate('toast.pinFailed'))
      })
    } else if (fork) void openFork(fork)
  }
  async function openFork(fork: TabFork): Promise<void> {
    try {
      // onCreated can fire before title or workspace attachment succeeds. Wait for the final child ID.
      const childId = await fork.create(sourceId)
      if (!lifetime.aborted) fork.open(childId, sourceId)
    } catch (error) {
      if (lifetime.aborted) return
      const reason = error as { rpcError?: { code?: string } } | null
      if (reason?.rpcError?.code === 'session/migration-required') {
        menus.notify(fork.translate('toast.forkRequiresOpen'), false, {
          label: fork.translate('toast.openForkSource'),
          run: () => {
            if (lifetime.aborted) return
            if (fork.isArchived(sourceId)) menus.notify(fork.translate('toast.archivedNotOpenable'))
            else fork.open(sourceId)
          },
        })
      } else {
        menus.notify(fork.translate('shortcut.forkFailed'))
      }
    }
  }
  document.addEventListener('click', select, true)
  return () => document.removeEventListener('click', select, true)
}

export interface TabMenuAction {
  readonly id: string
  readonly label: string
  readonly disabled?: boolean
  readonly separatorBefore?: boolean
  readonly run: () => void
}

interface SessionTarget {
  readonly sessionId: string
  readonly displayTitle: string
  readonly source?: string
}

interface TabMenuProvider {
  readonly source: { getSnapshot(): unknown, subscribe(notify: () => void): () => void }
  resolve(sessionId: string): readonly TabMenuAction[]
}

/** The subset of the 0.2 `contextMenus` service used here. */
export interface HostContextMenus {
  readonly active?: {
    getSnapshot(): { readonly kind: string, readonly value: { readonly source?: string, readonly sessionId?: string } } | null
    subscribe(notify: () => void): () => void
  }
  register(contribution: {
    readonly id: string
    readonly target: 'session'
    readonly order: number
    observe(target: SessionTarget): readonly TabMenuProvider['source'][]
    resolve(target: SessionTarget): readonly (TabMenuAction & { readonly afterContent: boolean })[]
  }): () => void
  open(target: { readonly kind: 'session', readonly value: SessionTarget }, point: { readonly x: number, readonly y: number }): void
  close(): void
  notify(text: string, success?: boolean, action?: { label: string, run(): void }): void
}

export interface TabMenuOptions {
  fork?: TabFork
  pin?: {
    translate(key: string): string
    controller: Pick<TabController, 'pinAccess' | 'setPinned'>
  }
}

export interface TabMenuBridge {
  /** Prevent a group hover preview from covering an active host menu. */
  isOpen(): boolean
  /** Open the shared menu for a tab. Returns false when the host has none. */
  open(sessionId: string, displayTitle: string, point: { readonly x: number, readonly y: number }): boolean
  /** Supply the strip's actions and the source that updates them while a menu is open. */
  provide(provider: TabMenuProvider | undefined): void
  /** Attach the host service for its lifetime. */
  attach(host: HostContextMenus): () => void
}

export function createTabMenuBridge(options?: TabMenuOptions): TabMenuBridge {
  let host: HostContextMenus | undefined
  let provider: TabMenuProvider | undefined
  return {
    isOpen: () => host?.active?.getSnapshot() != null,
    open(sessionId, displayTitle, point) {
      if (!host) return false
      host.open({ kind: 'session', value: { sessionId, displayTitle, source: SOURCE } }, point)
      return true
    },
    provide(next) { provider = next },
    attach(service) {
      host = service
      const lifetime = new AbortController()
      // The sidebar opens the same target kind without the marker, so it gets no tab items.
      const unregister = service.register({
        id: 'dsh-tab-bar.tabs', target: 'session', order: 10_000,
        observe: target => target.source === SOURCE && provider ? [provider.source] : [],
        resolve: target => target.source === SOURCE && provider
          ? provider.resolve(target.sessionId).map(action => ({ ...action, afterContent: true }))
          : [],
      })
      const actions = options?.fork || options?.pin ? options : undefined
      let stopListening: (() => void) | undefined
      const follow = (): void => {
        stopListening?.()
        const current = service.active?.getSnapshot()
        stopListening = actions && current?.kind === 'session' && current.value.source === SOURCE && current.value.sessionId
          ? listenForTabAction(current.value.sessionId, actions, service, lifetime.signal) : undefined
      }
      const unsubscribe = actions && service.active?.subscribe(follow)
      follow()
      return () => {
        lifetime.abort()
        stopListening?.()
        unsubscribe?.()
        unregister()
        if (host === service) host = undefined
      }
    },
  }
}
