// Sheets stand on the menu at the bottom of the screen. They come up with their scene and go down again before the scene moves away.
import { sunk } from './sink.ts'

type Sheet = { card: HTMLElement; hold: HTMLElement; panel: HTMLElement; down: number }
const sheets = new Set<Sheet>()

/** On a phone each shop has its own stretch of the page. On a desktop both stand on the panel of the scene. */
function holderOf(card: HTMLElement) {
  const own = card.closest<HTMLElement>('.toko')
  return own && getComputedStyle(own).display !== 'contents' ? own : card.closest<HTMLElement>('.adegan')!
}
/** Pixels of scrolling until the sheet starts to move away with its place. */
const leftOf = ({ hold, panel }: Sheet, view: number) => hold.getBoundingClientRect().bottom - (hold.matches('.toko') ? view : panel.offsetHeight)

export function moveSheets() {
  const view = innerHeight, all = [...sheets]
  // Read everything first, then write, so that the browser measures only once.
  const next = all.map((sheet) => sunk(leftOf(sheet, view), sheet.card.offsetHeight, view))
  all.forEach((sheet, i) => {
    if (next[i] === sheet.down) return
    sheet.down = next[i]
    // Its soft upper edge stands out by --lunak, that has to go down too.
    sheet.card.style.transform = next[i] ? `translate3d(0, calc(${next[i].toFixed(4)} * (100% + var(--lunak))), 0)` : ''
  })
}

/** Lets a sheet rise and sink with the page. */
export function holdSheet(card: HTMLElement): () => void {
  const sheet: Sheet = { card, hold: holderOf(card), panel: card.closest<HTMLElement>('.panggung')!, down: 0 }
  const resized = new ResizeObserver(() => {
    sheet.hold = holderOf(card)
    moveSheets()
  })
  resized.observe(card)
  // Somebody comes back with the Tab key: bring the sheet up again.
  const focused = () => {
    if (!sheet.down || !card.querySelector(':focus-visible')) return
    const view = innerHeight, back = Math.min(card.offsetHeight, view * 0.45) - leftOf(sheet, view)
    scrollBy({ top: -back - 2, behavior: 'instant' })
  }
  card.addEventListener('focusin', focused)
  sheets.add(sheet)
  moveSheets()
  return () => {
    sheets.delete(sheet)
    resized.disconnect()
    card.removeEventListener('focusin', focused)
    card.style.transform = ''
  }
}
