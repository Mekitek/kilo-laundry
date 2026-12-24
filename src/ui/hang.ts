// The shop cards hang on a rope: this moves them, and tells the canvas where their glass and the rope are.
import { createSwing, layDown, type Turn } from '../lib/hang.ts'

/** Where the pegs hold a card, as part of its width. Also in styles.css. */
const PEGS = [0.14, 0.86]
/** A piece of glass on a card that is not straight: its place on the straight card, and how the card is turned. */
export type Hung = { rect: DOMRect; turn: Turn }
/** x, y and how clear it is, for every point that holds the rope. sags: how far it hangs in between. */
export type RopeHold = { points: [x: number, y: number, light: number][]; sags: number[] }

export function createHangs(calm: boolean) {
  const strength = calm ? 0.5 : 1
  const cards = [...document.querySelectorAll<HTMLElement>('.toko .lembar')].map((element, i) => ({ element, side: i ? 1 : -1, style: getComputedStyle(element), swing: createSwing(), light: 0, box: null as DOMRect | null, parts: new Map<Element, DOMRect>() }))
  type Card = (typeof cards)[number]
  const cardOf = (target: EventTarget | null) => {
    const element = target instanceof Element ? target.closest('.toko .lembar') : null
    return element && !(target as Element).closest('a, button') ? cards.find((c) => c.element === element) : undefined
  }
  const straighten = (card: Card) => {
    card.element.style.transform = ''
    card.box = null
    card.parts.clear()
  }
  /** Only right while the card is straight. */
  const measure = (card: Card) => {
    card.box = card.element.getBoundingClientRect()
    for (const part of [card.element, ...card.element.getElementsByClassName('tombol')]) card.parts.set(part, part.getBoundingClientRect())
  }
  const turnOf = ({ swing, box }: Card): Turn => ({ x: box!.left + box!.width / 2, y: box!.top, a: swing.a, s: swing.s })
  const sizes = new ResizeObserver(() => cards.forEach(straighten))
  for (const { element } of cards) sizes.observe(element)

  return {
    /** wind: from scrolling, as an angle. */
    frame(dt: number, wind: number) {
      for (const card of cards) {
        const { element, style, swing, side } = card, light = Number(style.opacity)
        if (light < 0.02) {
          if (card.light) straighten(card)
          card.light = 0
          continue
        }
        // It comes as if somebody had just hung it up.
        if (!card.light) swing.drop({ a: -0.32 * strength, s: 0.03 * side * strength })
        card.light = light
        if (!swing.still || wind) {
          if (!card.box) measure(card)
          swing.pass(dt, wind * strength)
        }
        if (swing.still) {
          if (card.box) straighten(card)
        } else element.style.transform = `perspective(900px) rotateX(${swing.a.toFixed(4)}rad) rotateZ(${swing.s.toFixed(5)}rad)`
      }
    },
    /** The mouse passes over a card. */
    brush(target: EventTarget | null, dx: number, dy: number) {
      cardOf(target)?.swing.push(-dy * 0.0045 * strength, dx * 0.0011 * strength)
    },
    tap(target: EventTarget | null, x: number) {
      const card = cardOf(target)
      if (!card) return
      const { left, width } = card.box ?? card.element.getBoundingClientRect()
      card.swing.push(-1.15 * strength, ((x - left) / width - 0.5) * 0.42 * strength)
    },
    /** null: the piece is where the browser says. */
    hungOf(piece: Element): Hung | null {
      const card = cards.find((c) => c.box && c.parts.has(piece))
      return card ? { rect: card.parts.get(piece)!, turn: turnOf(card) } : null
    },
    /** rings: where the rope is tied on the buoys, on the page. Without them every card has its own rope. */
    ropes(rings: readonly (readonly [number, number])[], width: number): RopeHold[] {
      const holds = cards.filter((c) => c.light).map((card) => {
        const box = card.box ?? card.element.getBoundingClientRect(), turn = turnOf({ ...card, box })
        return { top: box.top, light: card.light, pegs: PEGS.map((at) => [...layDown(turn, box.left + box.width * at, box.top), card.light] as [number, number, number]) }
      })
      if (!holds.length) return []
      const end = (x: number, hold: (typeof holds)[number]): [number, number, number] => [x, hold.top - width * 0.02 - 18, hold.light]
      if (rings.length < 2 || holds.length < 2) return holds.map((h) => ({ points: [end(-12, h), ...h.pegs, end(width + 12, h)], sags: [5, 3, 5] }))
      const [a, b] = holds, light = Math.min(a.light, b.light)
      return [{ points: [end(-12, a), ...a.pegs, ...rings.map(([x, y]) => [x, y, light] as [number, number, number]), ...b.pegs, end(width + 12, b)], sags: [4, 3, 26, 30, 26, 3, 4] }]
    },
    fresh: () => cards.forEach(straighten),
    stop() {
      sizes.disconnect()
      cards.forEach(straighten)
    },
  }
}
