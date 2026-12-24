import type { Hung } from './hang.ts'
import { MOST_LENSES, isAway, lensOf, type Lens, type Look } from '../lib/lens.ts'

const LOOKS: [className: string, look: (piece: Element) => Look][] = [
  ['kaca', (piece) => (piece.classList.contains('menu') ? 'tetes' : 'kartu')], ['tombol', () => 'tetes'], ['tetes', () => 'tetes'],
]
/** Finds the glass that is on the screen now, large pieces first: small ones lie on them. Only what is seen gets measured. */
export function createLenses(hungOf: (piece: Element) => Hung | null) {
  // These lists follow the page by themselves.
  const lists = LOOKS.map(([name, look]) => [document.getElementsByClassName(name), look] as const)
  type Group = { element: HTMLElement; style: CSSStyleDeclaration; seen: number }
  const groups = new Map<HTMLElement, Group>(), groupOf = new WeakMap<Element, Group | null>()
  const findGroup = (piece: Element) => {
    const element = piece.closest<HTMLElement>('[data-hadir], .menu, .lapis')
    if (!element) return null
    if (!groups.has(element)) groups.set(element, { element, style: getComputedStyle(element), seen: -1e4 })
    return groups.get(element)!
  }
  return (now: number): Lens[] => {
    const lenses: Lens[] = []
    for (const [list, look] of lists) for (const piece of list) {
      let group = groupOf.get(piece)
      if (group === undefined) groupOf.set(piece, (group = findGroup(piece)))
      if (!group || lenses.length === MOST_LENSES) continue
      const { element, style } = group, { kini } = element.dataset
      if (kini === 'ada') group.seen = now
      if (isAway(kini, now - group.seen) || (element instanceof HTMLDialogElement && !element.open)) continue
      const alpha = Number(style.opacity) * (piece === element ? 1 : Number(getComputedStyle(piece).opacity))
      const hung = alpha ? hungOf(piece) : null
      const lens = alpha && lensOf(look(piece), hung?.rect ?? piece.getBoundingClientRect(), parseFloat(getComputedStyle(piece).borderTopLeftRadius), alpha)
      if (lens) lenses.push(hung ? { ...lens, turn: hung.turn } : lens)
    }
    return lenses
  }
}
