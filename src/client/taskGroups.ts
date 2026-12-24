import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type { SessionTab } from './controller.ts'

export function tabState(tab: Pick<SessionTab, 'pendingInteraction' | 'running' | 'subagentRunning' | 'unread'>) {
  return tab.pendingInteraction ?? (tab.running ? 'running' : tab.subagentRunning ? 'subagent' : tab.unread)
}

export type TaskState = NonNullable<ReturnType<typeof tabState>>
export const taskLabels = {
  approval: 'tab.waitingApproval', question: 'tab.waitingAnswer', 'plan-review': 'tab.planReview',
  running: 'tasks.running', subagent: 'tasks.subagent', done: 'tasks.unread', failed: 'tasks.error',
} as const

export const taskOrder = ['pending', 'failed', 'running', 'done'] as const
export type TaskGroup = typeof taskOrder[number]
export const taskDotStates = {
  pending: 'warning', failed: 'error', running: 'ongoing', done: 'done',
} as const satisfies Record<TaskGroup, StateDotState>

export function taskGroup(state: TaskState): TaskGroup {
  if (state === 'subagent') return 'running'
  return state === 'approval' || state === 'plan-review' || state === 'question' ? 'pending' : state
}

// The active tab stays visible when its group is collapsed.
export function hiddenTaskGroup(tabs: readonly SessionTab[], activeId: string | null): TaskGroup | undefined {
  let priority: number = taskOrder.length
  for (const tab of tabs) {
    if (tab.id === activeId) continue
    const state = tabState(tab)
    if (state) priority = Math.min(priority, taskOrder.indexOf(taskGroup(state)))
  }
  return taskOrder[priority]
}

export function groupTasks(tabs: readonly SessionTab[]) {
  const groups: Record<TaskGroup, SessionTab[]> = { pending: [], failed: [], running: [], done: [] }
  // Controller tabs are unique by session ID and already in strip order.
  for (const tab of tabs) {
    const state = tabState(tab)
    if (state) groups[taskGroup(state)].push(tab)
  }
  return groups
}
