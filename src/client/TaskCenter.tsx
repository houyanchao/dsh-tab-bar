import { Fragment, useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionTab, TabController } from './controller.ts'
import type { TabKey } from './locales.ts'
import { groupTasks, tabState, taskDotStates, taskLabels, taskOrder } from './taskGroups.ts'
import css from './taskCenter.module.css'

interface Props {
  tabs: readonly SessionTab[]
  activeId: string | null
  subscribeTaskRequests: TabController['subscribeTaskRequests']
  restoring: boolean
  workspaceName(id: string): string
  t: Translate<TabKey>
  open: boolean
  setOpen(value: boolean): void
  onShow(): void
  onSelect(id: string): void
}

function Icon({ kind }: { kind: 'list' | 'close' }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'list' && <path d="m2 5 1.5 1.5L6.5 3M10 5h8M2 11l1.5 1.5L6.5 9M10 11h8M3 17h15" />}
    {kind === 'close' && <path d="m5 5 10 10M15 5 5 15" />}
  </svg>
}

type Notice = { ids: Set<string>, sequence: number }

// Keep only requests in this burst. Previously dismissed requests still count
// towards the badge, but shouldn't reappear when a different chat asks for help.
function useTaskNotice(pending: readonly SessionTab[], activeId: string | null, open: boolean, subscribe: Props['subscribeTaskRequests']) {
  const [notice, setNotice] = useState<Notice | null>(null)
  useLayoutEffect(() => {
    if (open) return
    return subscribe((arrivals, superseded) => {
      setNotice(previous => {
        const ids = new Set(previous?.ids)
        for (const id of superseded) ids.delete(id)
        for (const id of arrivals) ids.add(id)
        if (!ids.size) return null
        return { ids, sequence: (previous?.sequence ?? 0) + (arrivals.length ? 1 : 0) }
      })
    })
  }, [subscribe, open])

  const rows = useMemo(() => notice && !open
    ? pending.filter(tab => tab.id !== activeId && notice.ids.has(tab.id))
    : [], [pending, activeId, open, notice])
  useLayoutEffect(() => {
    if (notice && rows.length !== notice.ids.size) {
      // An arrival can already be queued for the same update that removed a row.
      const trimmed = rows.length ? { ...notice, ids: new Set(rows.map(tab => tab.id)) } : null
      setNotice(current => current === notice ? trimmed : current)
    }
  }, [notice, rows])
  return { rows, sequence: notice?.sequence, setNotice }
}

function noticeSummary(rows: SessionTab[], t: Translate<TabKey>, workspaceName: Props['workspaceName']) {
  if (rows.length === 1) {
    const tab = rows[0]!
    return {
      title: t(taskLabels[tab.pendingInteraction!]),
      detail: workspaceName(tab.workspaceId) + ' · ' + (tab.title.trim() || t('tab.untitled')),
    }
  }
  const kinds = ['approval', 'question', 'plan-review'] as const
  const detail = kinds.flatMap(kind => {
    const count = rows.filter(tab => tab.pendingInteraction === kind).length
    return count ? [t(`notice.${kind}`, { count })] : []
  }).join(' · ')
  return { title: t('notice.total', { count: rows.length }), detail }
}

function watchNotice(node: HTMLElement, dismiss: () => void) {
  let remaining = 10_000
  let started = 0
  let timer: number | undefined
  const pause = () => {
    if (timer === undefined) return
    window.clearTimeout(timer)
    timer = undefined
    remaining -= performance.now() - started
  }
  const resume = () => {
    if (timer !== undefined || node.matches(':hover, :focus-within')) return
    started = performance.now()
    timer = window.setTimeout(dismiss, remaining)
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) dismiss()
  }
  resume()
  node.addEventListener('pointerenter', pause)
  node.addEventListener('pointerleave', resume)
  node.addEventListener('focusin', pause)
  node.addEventListener('focusout', resume)
  window.addEventListener('keydown', escape)
  return () => {
    pause()
    node.removeEventListener('pointerenter', pause)
    node.removeEventListener('pointerleave', resume)
    node.removeEventListener('focusin', pause)
    node.removeEventListener('focusout', resume)
    window.removeEventListener('keydown', escape)
  }
}

export function TaskCenter({ tabs, activeId, subscribeTaskRequests, restoring, workspaceName, t, open, setOpen, onShow, onSelect }: Props) {
  const groups = useMemo(() => groupTasks(tabs), [tabs])
  const count = groups.pending.length
  const first = taskOrder.find(key => groups[key].length)
  const title = t('tasks.title')
  const summary = [title, ...taskOrder.map(key => t(`tasks.${key}`) + ' ' + groups[key].length)].join(' · ')
  const panelId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const focused = useRef<{ id: string, index: number } | null>(null)
  const { rows, sequence, setNotice } = useTaskNotice(groups.pending, activeId, open, subscribeTaskRequests)
  const notice = rows.length ? noticeSummary(rows, t, workspaceName) : null
  const showingNotice = !!notice
  const dismissNotice = useCallback(() => {
    if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true })
    setNotice(null)
  }, [setNotice])

  useLayoutEffect(() => {
    const button = trigger.current
    const node = panel.current
    if (!button || !node) return
    const place = () => {
      const rect = button.getBoundingClientRect()
      const top = rect.bottom + 8
      node.style.top = top + 'px'
      node.style.right = Math.max(12, Math.min(innerWidth - rect.right, innerWidth - node.offsetWidth - 12)) + 'px'
      node.style.maxHeight = Math.min(620, innerHeight - top - 12) + 'px'
    }
    place()
    const observer = new ResizeObserver(place)
    if (button.parentElement) observer.observe(button.parentElement)
    window.addEventListener('resize', place)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [open, showingNotice])

  useLayoutEffect(() => {
    if (showingNotice && panel.current) return watchNotice(panel.current, dismissNotice)
  }, [showingNotice, sequence, dismissNotice])

  useLayoutEffect(() => {
    const button = trigger.current
    const node = panel.current
    if (!open || !button || !node) return
    const outside = (event: Event) => {
      if (event.target instanceof Node && !node.contains(event.target) && !button.contains(event.target)) setOpen(false)
    }
    const dismiss = () => setOpen(false)
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      dismiss()
      button.focus()
    }
    window.addEventListener('blur', dismiss)
    window.addEventListener('keydown', escape, true)
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    const initial = node.querySelector<HTMLButtonElement>('[data-task-id]') ?? close.current
    initial?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('blur', dismiss)
      window.removeEventListener('keydown', escape, true)
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      focused.current = null
    }
  }, [open, setOpen])

  // A status update may move a focused session into a different section.
  useLayoutEffect(() => {
    const previous = focused.current
    if (!previous || !panel.current) return
    const rows = Array.from(panel.current.querySelectorAll<HTMLButtonElement>('[data-task-id]'))
    const index = rows.findIndex(row => row.dataset.taskId === previous.id)
    if (index >= 0) previous.index = index
    if (document.activeElement === document.body) {
      const target = rows[Math.min(previous.index, rows.length - 1)] ?? close.current
      target?.focus()
    }
  }, [groups])

  return <>
    <button type="button" ref={trigger} className={css.trigger} data-dsh-tab-bar="tasks"
      data-state={first} aria-label={summary} title={summary} aria-haspopup="dialog"
      aria-expanded={open} aria-controls={open ? panelId : undefined}
      onClick={() => { if (!open) onShow(); setOpen(!open) }}>
      <Icon kind="list" />
      {count > 0 && <span key={sequence} aria-hidden="true" className={css.badge} data-pulse={showingNotice || undefined}>
        {count > 99 ? '99+' : count}
      </span>}
    </button>
    {notice && createPortal(
      <div ref={panel} className={`${css.panel} ${css.notice}`} data-dsh-tab-bar="task-notice">
        <span className={css.signal}><StateDot state="warning" size={12} /></span>
        <div className={css.caption} role="status" aria-atomic="true">
          <span>{notice.title}</span>
          <span title={notice.detail}>{notice.detail}</span>
        </div>
        <button type="button" className={css.visit} data-dsh-tab-bar="notice-open"
          onClick={() => {
            setNotice(null)
            onShow()
            if (rows.length === 1) onSelect(rows[0]!.id)
            else setOpen(true)
          }}>{t(rows.length === 1 ? 'notice.open' : 'notice.tasks')}</button>
        <button type="button" className={css.dismiss} data-dsh-tab-bar="notice-dismiss"
          aria-label={t('notice.dismiss')} title={t('notice.dismiss')}
          onClick={dismissNotice}><Icon kind="close" /></button>
      </div>, document.body,
    )}
    {open && createPortal(
      <div role="dialog" aria-label={title} id={panelId} ref={panel} className={css.panel} data-dsh-tab-bar="task-center"
        onKeyDown={event => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
          event.preventDefault()
          event.stopPropagation()
          const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-task-id]'))
          if (!rows.length) return
          const index = rows.findIndex(row => row === event.target)
          const next = event.key === 'ArrowDown' ? index + 1 : index <= 0 ? rows.length - 1 : index - 1
          rows[next % rows.length]?.focus()
        }}>
        <div className={css.header}>
          <strong>{title}</strong><span>{t('tasks.scope')}</span>
          <button type="button" ref={close} aria-label={t('tasks.close')} onFocus={() => { focused.current = null }}
            onClick={() => { setOpen(false); trigger.current?.focus() }}><Icon kind="close" /></button>
        </div>
        <div className={css.rows}>
          {taskOrder.map(key => groups[key].length > 0 && <Fragment key={key}>
            <div className={css.heading}>{t(`tasks.${key}`)} <span>{groups[key].length}</span></div>
            {groups[key].map(tab => {
              const name = tab.title.trim() || t('tab.untitled')
              const workspace = workspaceName(tab.workspaceId)
              const label = taskLabels[tabState(tab)!]
              return <button key={tab.id} data-task-id={tab.id} type="button" className={css.row}
                data-state={key} title={name + ' · ' + workspace} aria-current={activeId === tab.id || undefined}
                onFocus={event => {
                  const rows = panel.current?.querySelectorAll('[data-task-id]')
                  focused.current = { id: tab.id, index: Array.from(rows ?? []).indexOf(event.currentTarget) }
                }}
                onClick={() => { setOpen(false); onSelect(tab.id) }}>
                <span className={css.indicator}><StateDot state={taskDotStates[key]} /></span>
                <span className={css.caption}><span>{name}</span>
                  <span>{workspace}{activeId === tab.id && ' · ' + t('tasks.current')}</span>
                </span>
                <span className={css.state}>{t(label)}</span>
              </button>
            })}
          </Fragment>)}
          {(restoring || !first) && <div className={css.empty}>{t(restoring ? 'tasks.restoring' : 'tasks.empty')}</div>}
        </div>
      </div>, document.body,
    )}
  </>
}
