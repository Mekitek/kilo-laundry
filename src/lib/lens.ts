// Liquid glass. A lens is a piece of the page that bends the 3D picture behind it: src/ui/lenses.ts finds them, src/world/glass.ts
// draws them on the canvas. Colour, bright edge and shadow of the glass are in styles.css.
import type { Turn } from './hang.ts'

/** kartu: a card to read on, calm in the middle. tetes: menu and buttons, clear like a drop of water. */
export type Look = 'kartu' | 'tetes'
/** In CSS pixels from the top left of the screen. rim: how wide the bent edge is. bend: how far it moves the picture. soft: 1 = frosted. */
export type Lens = { x: number; y: number; w: number; h: number; round: number; rim: number; bend: number; soft: number; alpha: number; /** on a card that swings */ turn?: Turn }
export const MOST_LENSES = 24
/** Milliseconds that words need to fade out, a little more than in styles.css. */
const FADED = 400

/** Size of the picture in CSS pixels, as it is shown. innerWidth counts the scroll bar too: with that, all glass sits up to 17 pixels left of its frame. */
export const pageSize = (canvas: { clientWidth: number; clientHeight: number }, page: { innerWidth: number; innerHeight: number }) =>
  ({ width: canvas.clientWidth || page.innerWidth, height: canvas.clientHeight || page.innerHeight })

export function lensOf(look: Look, { left, top, width, height }: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>, radius: number, alpha: number): Lens | null {
  if (alpha < 0.01 || width < 2 || height < 2) return null
  const round = Math.min(radius, width / 2, height / 2), card = look === 'kartu', rim = Math.max(1, card ? round * 0.72 : Math.min(round, 24))
  return { x: left, y: top, w: width, h: height, round, rim, bend: rim * (card ? 1.5 : 1.9), soft: card ? 1 : 0, alpha }
}
/** now: data-kini of the group of words. since: milliseconds since it was last there. */
export const isAway = (now: string | undefined, since: number) => now !== undefined && now !== 'ada' && since > FADED

/** The dark drop in the menu moves like water: one side goes first. from, to: left edges. */
export const stretchFor = (from: number | null, to: number) => (from === null || from === to ? undefined : to > from ? 'kanan' : 'kiri')
