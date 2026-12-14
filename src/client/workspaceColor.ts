// Allocation order, with at least 108° between consecutive OKLCH hues.
const palette: readonly (readonly [
  lightFill: string, darkFill: string, lightInk: string, darkInk: string, lightLine: string, darkLine: string,
])[] = [
  ['#76d48c', '#03672d', '#023e19', '#d9fade', '#059443', '#67c17d'], // Green
  ['#d9a1fb', '#70388e', '#451b5b', '#f6ebfe', '#9a5abf', '#c591e5'], // Violet
  ['#feb06f', '#7f4502', '#4d2802', '#feecde', '#b46402', '#e6944d'], // Orange
  ['#4cd9e6', '#036169', '#023a3f', '#ccfafe', '#078b95', '#06c0ce'], // Cyan
  ['#fe99af', '#922749', '#5e0b29', '#feeaed', '#c5496c', '#ee859d'], // Rose
  ['#92bdfe', '#1852a3', '#022f6b', '#e7f1fe', '#3779d8', '#74abfc'], // Blue
  ['#c3ce62', '#555b03', '#323602', '#eff4ce', '#7b8303', '#a9b348'], // Lime
  ['#ec9ae5', '#7f307b', '#50154d', '#fee8fb', '#ae51a7', '#d88ad1'], // Orchid
  ['#53dbce', '#04635c', '#033b36', '#cbfbf5', '#068e84', '#03c4b6'], // Teal
  ['#f3b956', '#714e02', '#442e03', '#feedd4', '#a17005', '#d79e3b'], // Amber
  ['#a9b6fe', '#4349a3', '#25286b', '#eceffe', '#636ed8', '#94a2fc'], // Indigo
  ['#a4d679', '#3a6302', '#213b02', '#e4f8d5', '#558d02', '#8bbb61'], // Leaf
  ['#fb96cb', '#8b2a63', '#590f3c', '#fee9f3', '#bc4b8b', '#e686b8'], // Pink
  ['#5bd4f9', '#045f76', '#033847', '#dbf5fe', '#0388a8', '#1fbbe5'], // Ocean
  ['#fea07b', '#903402', '#571d02', '#feebe4', '#c6521c', '#ee8c65'], // Coral
  ['#6adbb4', '#04654c', '#023c2c', '#d1fbe9', '#04906d', '#3dc49a'], // Mint
  ['#bfadfe', '#5c409c', '#382166', '#f0edfe', '#8263cf', '#af99f4'], // Iris
  ['#dec354', '#655502', '#3c3202', '#f9f0cb', '#907a03', '#c3a939'], // Gold
  ['#71c5fe', '#035b88', '#023652', '#e3f2fe', '#0683c0', '#50b4f4'], // Sky
  ['#fe9d96', '#95292b', '#600d12', '#feeae9', '#c84b4a', '#f18781'], // Red
]

function pair(index: number, offset: 0 | 2 | 4): string {
  const count = palette.length
  const colors = palette[((index % count) + count) % count]!
  return `light-dark(${colors[offset]}, ${colors[offset + 1]})`
}

export const workspaceColor = (index: number) => pair(index, 0)
export const workspaceInk = (index: number) => pair(index, 2)
export const workspaceLine = (index: number) => pair(index, 4)

/** Keep colors only for groups still open in this window. */
export function workspaceSlots(previous: ReadonlyMap<string, number>, open: Iterable<string>): ReadonlyMap<string, number> {
  const groups = new Set(open)
  groups.delete('')
  const order = [...groups]
  if (order.length === previous.size && order.every(id => previous.has(id))) return previous

  // Reserve survivors before handling a new group inserted to their left.
  const usage = new Array<number>(palette.length).fill(0)
  for (const id of groups) {
    const slot = previous.get(id)
    if (slot !== undefined) usage[slot]++
  }

  const next = new Map<string, number>()
  for (const [index, id] of order.entries()) {
    let slot = previous.get(id)
    if (slot === undefined) {
      slot = usage.indexOf(0)
      if (slot === -1) {
        // All colors are in use. Prefer the least-used color away from both neighbors.
        const left = next.get(order[index - 1]!)
        const right = previous.get(order[index + 1]!)
        const candidates = usage.map((count, i) => i === left || i === right ? Infinity : count)
        slot = candidates.indexOf(Math.min(...candidates))
      }
      usage[slot]++
    }
    next.set(id, slot)
  }
  return next
}

/** Match the strip order even before a pending workspace has a real session. */
export function workspaceOrderWithPending(open: Iterable<string>, pending: Iterable<string>, registry: Iterable<string>): string[] {
  const groups = new Set([...open, ...pending])
  const order = [...new Set([...registry, ...groups])].filter(id => id && groups.has(id))
  if (groups.has('')) order.push('')
  return order
}
