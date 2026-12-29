import type { Context } from '@deepseek-ai/cordis';
import type { NavigationTabs } from './navigationTabs.tsx';
import { type TaskState } from './taskGroups.ts';
export declare const EMPTY_PANEL_ID = "dsh-tab-bar-empty";
export interface WorkspaceSession extends Pick<SessionTab, 'id' | 'title'> {
    readonly state?: TaskState;
}
export interface SessionTab {
    readonly id: string;
    readonly title: string;
    readonly running: boolean;
    /** The session itself is idle but a subagent is still running. */
    readonly subagentRunning?: boolean;
    readonly pendingInteraction?: 'approval' | 'plan-review' | 'question';
    readonly workspaceId: string;
    readonly forkSource?: Pick<SessionTab, 'id' | 'title'>;
    readonly pinned?: true;
    readonly pinPending?: true;
    /** An unread completion or a session the user marked unread. */
    readonly unread?: 'done' | 'failed';
    /** This unread item currently allows marking read without switching tabs. */
    readonly canMarkRead?: true;
}
export type ClosedTab = Pick<SessionTab, 'id' | 'title' | 'workspaceId' | 'pinned'>;
/** A pin request can still succeed while the user closes the rest of a group. */
export declare function canBulkClose(tab: SessionTab): boolean;
interface PendingInteraction {
    readonly kind: string;
    readonly key?: string;
    /** Newer hosts can also publish a restored or read-only question card. */
    readonly review?: unknown;
    getSnapshot?(): {
        readonly state?: string;
    };
}
/** Earlier session status tables expose reminders without a write API. */
export type SessionStatusSource = Observable<ReadonlyMap<string, {
    readonly running?: boolean;
    readonly pendingInteraction?: PendingInteraction;
    readonly completionUnread: boolean;
    readonly completionFailed?: boolean;
}>> & {
    readonly readingReady?: Observable<boolean>;
    mark?(id: string, unread: boolean): Promise<void>;
};
type PendingInteractionSource = Observable<ReadonlyMap<string, PendingInteraction>>;
type TaskRequestListener = (arrivals: readonly string[], superseded: readonly string[]) => void;
export interface TabWorkspace {
    readonly id: string;
    readonly name: string;
    readonly path: string;
}
export interface TabSnapshot {
    /** Target of the pending creation shown in the strip. An empty string means ungrouped. */
    readonly creatingWorkspace: string | null;
    /** The creation that still owns navigation to the new conversation. */
    readonly foregroundCreation: number | null;
    /** The foreground creation exceeded the loading-page delay and is still opening. */
    readonly showCreationLoadingPage: boolean;
    /** The displayed placeholder belongs to the foreground request, before its real ID exists. */
    readonly isCreatingTabSelected: boolean;
    /** Cached sessions waiting for the first grouped display. */
    readonly restoringTabIds: ReadonlySet<string> | null;
    readonly restoringPanelIds: ReadonlySet<string> | null;
    readonly tabs: readonly SessionTab[];
    /** Window-local entries for the empty page, newest gesture first. */
    readonly recentlyClosed: readonly ClosedTab[];
    /** Newest gesture with at least two entries left in the history. */
    readonly lastClosedBatch: {
        readonly id: symbol;
        readonly size: number;
    } | null;
    readonly activeId: string | null;
    /** The session requested from the tab strip before the host switches pages. */
    readonly pendingSelectionId?: string;
    /** Destination after closing the last conversation. Null means the empty page. */
    readonly pendingPanelId?: string | null;
    /** Keep the strip mounted until the host accepts a close of its final tab. */
    readonly closingLastTab?: true;
    readonly refreshableId: string | null;
    readonly workspaces: readonly TabWorkspace[];
    /** Window-local colors for open groups and their in-flight creations. */
    readonly workspaceColorSlots: ReadonlyMap<string, number>;
    readonly collapsedWorkspaceIds: readonly string[];
}
export interface TabController {
    subscribe(notify: () => void): () => void;
    /** New background requests and notices displaced by a previously seen request. */
    subscribeTaskRequests(notify: TaskRequestListener): () => void;
    getSnapshot(): TabSnapshot;
    subscribeWorkspaceSessions(notify: () => void): () => void;
    getWorkspaceSessions(workspaceId: string): readonly WorkspaceSession[];
    getSessionUpdatedAt(id: string): number | undefined;
    observePanel(id: string | null): void;
    beginPanelNavigation(): AbortSignal;
    selectPanel(id: string | null): void;
    /** A fork opens after its source, respecting the workspace's pinned section. */
    open(id: string, forkedFrom?: string): void;
    openAfterPaint(id: string, afterPaint: () => Promise<void>, fromFork?: string): Promise<void>;
    restoreClosedAfterPaint(target: string | symbol, afterPaint: () => Promise<void>): Promise<void>;
    /** Permission for the requested sidebar action, including host capability. */
    pinAccess(id: string, pinned: boolean): Observable<boolean>;
    setPinned(id: string, pinned: boolean): Promise<void>;
    markRead(id: string, expected: 'done' | 'failed'): Promise<void>;
    canRefresh(id: string): boolean;
    refresh(id: string): Promise<void>;
    close(id: string): void;
    closeAfterPaint(id: string, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void>;
    /** Close the workspace's unpinned tabs, including those hidden by its collapsed header. */
    closeGroupAfterPaint(workspaceId: string, afterPaint: () => Promise<void>, remainingPanel?: string | null): Promise<void>;
    /** Close unpinned tabs after `id` in strip order, or only those in its own group. */
    closeToRight(id: string, sameGroup: boolean): void;
    closeToRightAfterPaint(id: string, sameGroup: boolean, afterPaint: () => Promise<void>): Promise<void>;
    move(id: string, toIndex: number): void;
    canMoveBlank(id: string, workspaceId?: string): boolean;
    moveBlank(id: string, workspaceId: string, beforeLanding?: (targetId: string) => void, beforeId?: string | null): Promise<void>;
    toggleGroup(workspaceId: string): void;
    create(workspaceId?: string, afterPaint?: () => Promise<void>): Promise<void>;
    /** Follow the host's shared read state instead of the locally saved record. */
    followStatus(source: SessionStatusSource): () => void;
    followPendingInteractions(source: PendingInteractionSource): () => void;
    dispose(): void;
}
interface Observable<T> {
    getSnapshot(): T;
    subscribe(notify: () => void): () => void;
}
export declare function createTabController(ctx: Context, navigation?: Pick<NavigationTabs, 'cachedPanelIds' | 'getSnapshot' | 'subscribe' | 'pruneMissing'>): TabController;
export {};
