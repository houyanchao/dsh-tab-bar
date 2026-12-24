import type { SessionTab } from './controller.ts';
export declare function tabState(tab: Pick<SessionTab, 'pendingInteraction' | 'running' | 'subagentRunning' | 'unread'>): "done" | "failed" | "running" | "approval" | "plan-review" | "question" | "subagent" | undefined;
export type TaskState = NonNullable<ReturnType<typeof tabState>>;
export declare const taskLabels: {
    readonly approval: "tab.waitingApproval";
    readonly question: "tab.waitingAnswer";
    readonly 'plan-review': "tab.planReview";
    readonly running: "tasks.running";
    readonly subagent: "tasks.subagent";
    readonly done: "tasks.unread";
    readonly failed: "tasks.error";
};
export declare const taskOrder: readonly ["pending", "failed", "running", "done"];
export type TaskGroup = typeof taskOrder[number];
export declare const taskDotStates: {
    readonly pending: "warning";
    readonly failed: "error";
    readonly running: "ongoing";
    readonly done: "done";
};
export declare function taskGroup(state: TaskState): TaskGroup;
export declare function hiddenTaskGroup(tabs: readonly SessionTab[], activeId: string | null): TaskGroup | undefined;
export declare function groupTasks(tabs: readonly SessionTab[]): Record<"done" | "failed" | "pending" | "running", SessionTab[]>;
