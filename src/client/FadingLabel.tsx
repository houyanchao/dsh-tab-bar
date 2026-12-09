import { useLayoutEffect, useRef } from 'react'
import css from './tabs.module.css'

export function FadingLabel({ className, children }: { className: string, children: string }) {
  const label = useRef<HTMLSpanElement>(null)
  const text = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const clip = label.current
    const content = text.current
    if (!clip || !content) return
    // The label can resize independently of its text, for example when a group shows its count.
    const observer = new ResizeObserver(() => {
      clip.toggleAttribute('data-truncated', content.getBoundingClientRect().width > clip.getBoundingClientRect().width)
    })
    observer.observe(clip)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return <span ref={label} className={className}>
    <span ref={text} className={css.labelText}>{children}</span>
  </span>
}
