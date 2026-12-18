import { useLayoutEffect, useState } from 'react'

// DS Bot paints its own team workspace only while its shell is mounted. In Agent
// mode it withdraws that shell and the regular DSH sidebar returns.
const dsBotShell = '.bt-leftcol'

export function isDsBotSurface(ownerDocument: Pick<Document, 'querySelector'> = document): boolean {
  return ownerDocument.querySelector(dsBotShell) !== null
}

export function observeDsBotSurface(ownerDocument: Document, onChange: (active: boolean) => void): () => void {
  let shell = ownerDocument.querySelector(dsBotShell)
  let active = shell !== null
  onChange(active)
  const observer = new MutationObserver(() => {
    const next = shell?.isConnected ? shell : ownerDocument.querySelector(dsBotShell)
    const nextActive = next !== null
    shell = next
    if (nextActive === active) return
    active = nextActive
    onChange(active)
  })
  observer.observe(ownerDocument.documentElement ?? ownerDocument.body, { childList: true, subtree: true })
  return () => observer.disconnect()
}

export function useDsBotSurface(): boolean {
  const [active, setActive] = useState(() => isDsBotSurface())
  useLayoutEffect(() => observeDsBotSurface(document, setActive), [])
  return active
}
