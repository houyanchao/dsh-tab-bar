export type ForkSession = (id: string, ...args: unknown[]) => Promise<string> | void

/**
 * Recent hosts omit parentId on ordinary forks and expose no fork event.
 * Observe the successful result, leaving navigation (including no navigation)
 * to the caller. onCreated alone can still be followed by a failed fork.
 */
export function observeForks(workspace: { forkSession?: ForkSession }, report: (child: string, source: string) => void): () => void {
  const original = workspace.forkSession
  const own = Object.getOwnPropertyDescriptor(workspace, 'forkSession')
  if (typeof original !== 'function' || (own && !own.writable)) return () => {}

  let listener: typeof report | undefined = report
  const observe: ForkSession = function (this: unknown, source, ...args) {
    const result = original.call(this, source, ...args)
    if (listener && result && typeof result.then === 'function') {
      void result.then(child => {
        if (typeof child === 'string' && child && source && child !== source) listener?.(child, source)
      }, () => {})
    }
    return result
  }
  if (!Reflect.defineProperty(workspace, 'forkSession', {
    configurable: true, writable: true, ...own, value: observe,
  })) return () => {}

  return () => {
    listener = undefined
    // Cordis can proxy each method access. Compare the actual installed value,
    // and never undo a later replacement made by the host or another plugin.
    if (Object.getOwnPropertyDescriptor(workspace, 'forkSession')?.value !== observe) return
    if (own) Reflect.defineProperty(workspace, 'forkSession', own)
    else Reflect.deleteProperty(workspace, 'forkSession')
  }
}
