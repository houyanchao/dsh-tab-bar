import type { ClosedTab, SessionTab } from './controller.ts'

export interface ClosedEntry {
  readonly tab: Omit<ClosedTab, 'pinned'>
  readonly pendingOwner?: string
  /** One identity per gesture, even when several closes commit in the same frame. */
  readonly batch: symbol
}

export function closeBatch(tabs: readonly SessionTab[], closing: ReadonlySet<string>, pendingOwners: ReadonlyMap<string, string>) {
  const batch = Symbol()
  const entries = new Map<string, ClosedEntry>()
  for (const { id, title, workspaceId } of tabs) {
    if (!closing.has(id)) continue
    entries.set(id, { tab: { id, title, workspaceId }, batch, pendingOwner: pendingOwners.get(id) })
  }
  return entries
}
