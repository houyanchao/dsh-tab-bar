import type { ClosedTab, SessionTab } from './controller.ts';
export interface ClosedEntry {
    readonly tab: Omit<ClosedTab, 'pinned'>;
    readonly pendingOwner?: string;
    /** One identity per gesture, even when several closes commit in the same frame. */
    readonly batch: symbol;
}
export declare function closeBatch(tabs: readonly SessionTab[], closing: ReadonlySet<string>, pendingOwners: ReadonlyMap<string, string>): Map<string, ClosedEntry>;
