/** Give the strip a paint opportunity before asking the host to change pages. */
export function afterPaint(): Promise<void> {
  return new Promise(resolve => {
    const frame = requestAnimationFrame(() => {
      window.clearTimeout(fallback)
      window.setTimeout(resolve, 0)
    })
    // Hidden or throttled windows may stop delivering animation frames.
    const fallback = window.setTimeout(() => {
      cancelAnimationFrame(frame)
      resolve()
    }, 80)
  })
}
