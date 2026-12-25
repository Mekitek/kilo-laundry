// The shop cards hang on a rope: this moves them, and tells the canvas where their glass and the rope are.
import { createSwing, layDown, type Held, type Turn } from '../lib/hang.ts'

/** Where the pegs hold a card, as part of its width. Also in styles.css. */
const PEGS = [0.14, 0.86]
/** A piece of glass on a card that is not straight: its place on the straight card, and how the card is turned. */
export type Hung = { rect: DOMRect; turn: Turn }

export function createHangs(calm: boolean) {
  const strength = calm ? 0.5 : 1
  const cards = [...document.querySelectorAll<HTMLElement>('.toko .lembar')].map((element, i) => ({ element, side: i ? 1 : -1, style: getComputedStyle(element), swing: createSwing(), light: 0, turned: '', box: null as DOMRect | null, parts: new Map<Element, DOMRect>() }))
  type Card = (typeof cards)[number]
  const cardOf = (target: EventTarget | null) => {
    const element = target instanceof Element ? target.closest('.toko .lembar') : null
    return element && !(target as Element).closest('a, button') ? cards.find((c) => c.element === element) : undefined
  }
  const straighten = (card: Card) => {
    card.element.style.transform = card.turned = ''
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
  const fresh = () => cards.forEach(straighten)
  // The bar of a phone browser slides away: the cards move, but keep their size.
  addEventListener('resize', fresh)

  return {
    /** wind: from scrolling, as an angle. Only works it out: show() moves the cards, once everybody has read the page. */
    frame(dt: number, wind: number) {
      for (const card of cards) {
        const { style, swing, side } = card, light = Number(style.opacity)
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
        } else card.turned = `perspective(900px) rotateX(${swing.a.toFixed(3)}rad) rotateZ(${swing.s.toFixed(4)}rad)`
      }
    },
    /** Reading the page after a change makes the browser work it all out again in the middle of a picture. So this comes last. */
    show() {
      for (const { element, turned } of cards) if (turned && element.style.transform !== turned) element.style.transform = turned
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
    /** The cards that are seen, with their pegs. */
    held(): Held[] {
      return cards.flatMap((card, shop) => {
        if (!card.light) return []
        const box = card.box ?? card.element.getBoundingClientRect(), turn = turnOf({ ...card, box })
        return [{ shop, light: card.light, pegs: PEGS.map((at) => layDown(turn, box.left + box.width * at, box.top)) }]
      })
    },
    fresh,
    stop() {
      sizes.disconnect()
      removeEventListener('resize', fresh)
      fresh()
    },
  }
}
