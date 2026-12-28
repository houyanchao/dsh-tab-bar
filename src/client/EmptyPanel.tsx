import { useState, useSyncExternalStore } from 'react'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { TabController } from './controller.ts'
import type { NavigationTabs } from './navigationTabs.tsx'
import { afterPaint } from './afterPaint.ts'
import { PinIcon } from './PinIcon.tsx'
import css from './empty.module.css'

interface Props extends PropsLocale<'dsh-tab-bar'> {
  controller: TabController
  navigation: NavigationTabs
}

function RestoreIcon() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3v4h4M2.3 7a5.8 5.8 0 1 1 .9 4M8 5v3l2 1" />
  </svg>
}

export function EmptyPanel({ t, controller, navigation }: Props) {
  const { tabs, workspaces, recentlyClosed, lastClosedBatch, creatingWorkspace, closingLastTab } =
    useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  const panels = useSyncExternalStore(navigation.subscribe, navigation.getSnapshot)
  const showHistory = !tabs.length && !panels.length && creatingWorkspace == null && !closingLastTab && recentlyClosed.length > 0
  const [failed, setFailed] = useState(false)

  async function restore(target: string | symbol) {
    setFailed(false)
    try { await controller.restoreClosedAfterPaint(target, afterPaint) }
    catch { setFailed(true) }
  }

  return <div data-dsh-tab-bar-empty="" className={css.panel}>
    <div className={css.content}>
      <h2 className={css.title}>{t('empty.title')}</h2>
      <p className={css.hint}>{t('empty.hint')}</p>
      {showHistory && <section className={css.history}>
        <h3>{t('empty.recent')}</h3>
        {lastClosedBatch && <button type="button" className={css.batch} data-dsh-tab-bar="restore-batch"
          onClick={() => void restore(lastClosedBatch.id)}>
          <RestoreIcon />{t('empty.restoreBatch', { count: lastClosedBatch.size })}
        </button>}
        {recentlyClosed.map(tab => {
          const title = tab.title.trim() || t('tab.untitled')
          const workspace = workspaces.find(item => item.id === tab.workspaceId)?.name ?? (tab.workspaceId || t('workspace.ungrouped'))
          const label = [t('empty.restore', { name: title }), workspace, tab.pinned && t('tabs.pinned')].filter(Boolean).join(' · ')
          return <button type="button" key={tab.id} data-tab-choice={tab.id} title={label} aria-label={label}
            onClick={() => void restore(tab.id)}>
            <RestoreIcon />
            <span className={css.caption}><span>{title}</span><small>{workspace}</small></span>
            {tab.pinned && <PinIcon />}
          </button>
        })}
      </section>}
      {failed && <p role="alert" className={css.hint}>{t('error.open')}</p>}
    </div>
  </div>
}
