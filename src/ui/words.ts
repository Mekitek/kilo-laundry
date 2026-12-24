// Turns the name and the titles of the page into pictures for the canvas, and tells in every frame where they are. The text itself
// stays in the page, unseen, for screen readers, search and copying. Marked with data-air in the sections.
import { isAway } from '../lib/lens.ts'
import { wordRuns, type Box } from '../lib/words.ts'

/** A drawn title. pad: free space around the letters, so that they have room to bend. In CSS pixels. */
export type WordPicture = { canvas: HTMLCanvasElement; w: number; h: number; pad: number }
/** Where a picture is right now. */
export type WordPlace = Box & { i: number; alpha: number }

type Title = { element: HTMLElement; group: HTMLElement; style: CSSStyleDeclaration; seen: number; picture: WordPicture; /** from the corner of its group */ x: number; y: number }

/** How far a group is moved while it fades in or out. */
const moved = (style: CSSStyleDeclaration) => {
  const { m41, m42 } = new DOMMatrixReadOnly(style.transform === 'none' ? '' : style.transform)
  return [m41, m42]
}
/** Every word with its place on the screen. */
function* wordsOf(element: HTMLElement): Generator<[string, DOMRect]> {
  const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT), range = document.createRange()
  for (let node = walk.nextNode(); node; node = walk.nextNode()) for (const { 0: word, index } of node.textContent!.matchAll(/\S+/g)) {
    range.setStart(node, index)
    range.setEnd(node, index + word.length)
    yield [word, range.getBoundingClientRect()]
  }
}

function draw(element: HTMLElement, group: HTMLElement, style: CSSStyleDeclaration, sharp: number): Title | null {
  const look = getComputedStyle(element), size = parseFloat(look.fontSize), runs = wordRuns([...wordsOf(element)])
  const logos = [...element.querySelectorAll('img')].map((img) => ({ img, at: { left: img.offsetLeft, top: img.offsetTop, width: img.offsetWidth, height: img.offsetHeight } })).filter(({ img }) => img.complete && img.naturalWidth)
  if (!runs.length) return null
  const [mx, my] = moved(style), corner = group.getBoundingClientRect(), box = element.getBoundingClientRect(), pad = size * 0.42
  // Where it stands when it stands still. The picture starts at a whole dot of the screen, so that its letters stay crisp.
  const dot = (at: number) => Math.floor((at - pad) * sharp) / sharp
  const left = dot(box.left - mx), top = dot(box.top - my), w = Math.ceil((box.width + 2 * pad) * sharp + 1), h = Math.ceil((box.height + 2 * pad) * sharp + 1)
  // Drawn larger and made small again: smooth letters on computers that draw hard ones.
  const more = sharp >= 2 ? 1 : 3, large = Object.assign(document.createElement('canvas'), { width: w * more, height: h * more }), pen = large.getContext('2d')!
  pen.scale(sharp * more, sharp * more)
  pen.translate(-left - mx, -top - my)
  pen.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`
  pen.fillStyle = look.color
  const [, shade, blur] = /^(rgba?\([^)]*\)) \S+ \S+ ([\d.]+)px/.exec(look.textShadow) ?? []
  if (shade) {
    pen.shadowColor = shade
    pen.shadowBlur = Number(blur) * sharp * more
  }
  for (const { text, left, top, height } of runs) {
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(text)
    pen.fillText(text, left, top + (height * up) / (up + down))
  }
  for (const { img, at } of logos) pen.drawImage(img, box.left + at.left - element.offsetLeft, box.top + at.top - element.offsetTop, at.width, at.height)
  let canvas = large
  if (more > 1) {
    canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const small = canvas.getContext('2d')!
    small.imageSmoothingQuality = 'high'
    small.drawImage(large, 0, 0, w, h)
    large.width = large.height = 0
  }
  return { element, group, style, seen: -1e4, x: left + mx - corner.left, y: top + my - corner.top, picture: { canvas, w: w / sharp, h: h / sharp, pad } }
}

export function createWords() {
  let titles: Title[] = [], made = '', air = false
  const all = () => [...document.querySelectorAll<HTMLElement>('[data-air]')]
  const show = () => {
    for (const element of all()) element.dataset.air = ''
    air = false
  }
  return {
    /** Draws the titles again when their size has changed. Gives the new pictures, or null when the old ones are still right. */
    make(sharp: number): WordPicture[] | null {
      const elements = all(), key = [sharp, ...elements.map((e) => {
        const { left, top, width, height } = e.getBoundingClientRect(), [mx, my] = moved(getComputedStyle(e.closest<HTMLElement>('[data-hadir]')!))
        return [e.textContent, left - mx, top - my, width, height, ...[...e.querySelectorAll('img')].map((img) => img.complete)].join()
      })].join('|')
      if (key === made) return null
      made = key
      // A visitor who asked the system for strong colours gets the letters of the browser.
      const can = !matchMedia('(forced-colors: active)').matches
      titles = []
      show()
      for (const element of elements) {
        const group = element.closest<HTMLElement>('[data-hadir]')!, title = can && element.offsetWidth ? draw(element, group, getComputedStyle(group), sharp) : null
        if (title) titles.push(title)
      }
      return titles.map(({ picture }) => picture)
    },
    /** Tells when a title has other words, because the browser translates the page, or when the logo comes late. */
    watch(changed: () => void) {
      const eye = new MutationObserver(changed), logos = all().flatMap((element) => [...element.querySelectorAll('img')])
      for (const element of all()) eye.observe(element, { characterData: true, childList: true, subtree: true })
      for (const logo of logos) logo.addEventListener('load', changed)
      return () => {
        eye.disconnect()
        for (const logo of logos) logo.removeEventListener('load', changed)
      }
    },
    /** Who writes them: the canvas or the browser. */
    air(canvas: boolean) {
      if (canvas === air) return
      show()
      air = canvas
      if (canvas) for (const { element } of titles) element.dataset.air = 'kanvas'
    },
    drop() {
      titles = []
      show()
    },
    /** Only those that are seen. */
    places(now: number): WordPlace[] {
      const places: WordPlace[] = []
      titles.forEach((title, i) => {
        const { group, style, picture, x, y } = title, { kini } = group.dataset
        if (kini === 'ada') title.seen = now
        if (isAway(kini, now - title.seen)) return
        const alpha = Number(style.opacity)
        if (alpha < 0.01) return
        const { left, top } = group.getBoundingClientRect()
        places.push({ i, x: left + x, y: top + y, w: picture.w, h: picture.h, alpha })
      })
      return places
    },
  }
}
