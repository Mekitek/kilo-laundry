// Words stand still on the screen. Each group is there for its own part of the trip, and styles.css fades it in and out.
// The numbers follow the camera in src/world/rig.ts: in when it has arrived, out before it leaves.

/** Part of the trip where a group of words stands: from, to. */
export type Spot = readonly [from: number, to: number]
export type Now = 'nanti' | 'ada' | 'lewat'

export const SPOTS = {
  beranda: [-1, 0.3], tabung: [1.95, 2.68], harga: [2.93, 3.56], layanan: [3.93, 4.68], cabang: [4.93, 5.71], selesai: [5.97, 9],
  /** The bubble, once the stamp is on the shirt. */
  gelembung: [6.5, 9],
  /** On a phone there is room for one shop at a time. */
  toko: [[4.93, 5.2], [5.42, 5.71]],
} as const satisfies Record<string, Spot | Spot[]>

/** Step i of n in the how-to scene. */
export function stepSpot(i: number, n: number): Spot {
  const [from, to] = SPOTS.layanan, at = (k: number) => (k === n ? to : from + ((to - from) * k) / n)
  return [at(i), at(i + 1)]
}
export const standsAt = (p: number, [from, to]: Spot): Now => (p < from ? 'nanti' : p < to ? 'ada' : 'lewat')
/** Where to go for words that are asked for while they are away, by the Tab key for example. */
export const restOf = ([from, to]: Spot) => Math.max(0, from + Math.min(0.07, (to - from) / 2))

/** Deep water or the foot of the page is behind the menu: its glass gets thin and its words light. foot, menu: where they are on the screen, px. */
export const darkBehind = (p: number, foot: number, menu: number) => (p > 3.86 && p < 4.9) || foot < menu

/** Below this width there is room for one shop at a time, and for one step of the how-to. */
const WIDE = 1000
/** Where to go to see shop i. null: nowhere. It is in view already, or the visitor has left the shops. */
export const shopPlace = (i: number, p: number, width: number) =>
  width >= WIDE || standsAt(p, SPOTS.cabang) !== 'ada' || standsAt(p, SPOTS.toko[i]) === 'ada' ? null : restOf(SPOTS.toko[i])

const asText = (spot: Spot) => spot.join(' ')
/** For a group of words in a section. phone: another place on narrow screens. */
export const stand = (spot: Spot, phone?: Spot) => ({ 'data-hadir': asText(spot), 'data-hadir-hp': phone && asText(phone) })
const spotOf = ({ dataset }: HTMLElement) => ((innerWidth < WIDE && dataset.hadirHp) || dataset.hadir!).split(' ').map(Number) as unknown as Spot

/** Tells every group whether it is its turn. */
export function placeWords(p: number) {
  for (const words of document.querySelectorAll<HTMLElement>('[data-hadir]')) {
    const now = standsAt(p, spotOf(words))
    if (words.dataset.kini !== now) words.dataset.kini = now
    if (now !== 'ada') delete words.dataset.sentuh
  }
}
/** For when the page rests: what is there can be pressed. This reaches everything on a card, too much work for the middle of a swipe. */
export function wakeWords() {
  for (const words of document.querySelectorAll<HTMLElement>('[data-kini="ada"]')) if (words.dataset.kini === 'ada') words.dataset.sentuh = ''
}
/** Place in the trip for something that got the focus while its words are away, else null. */
export function placeOf(target: EventTarget | null): number | null {
  const words = target instanceof Element ? target.closest<HTMLElement>('[data-hadir]') : null
  return words && words.dataset.kini !== 'ada' ? restOf(spotOf(words)) : null
}
