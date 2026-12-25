/**
 * The loading screen: the window is the door of the washing machine and it fills with water. The markup is in index.html, so it
 * is there before any script. Starting the 3D blocks the page for up to half a second at a time, so
 * everything that moves is a CSS transform or opacity: the browser keeps those moving by itself.
 */
type Water = { setProperty: (name: string, value: string) => void }
type Parts = { page: { dataset: Record<string, string | undefined> }; app: { inert: boolean }; water: Water }

/** How long the way out takes. Must match the last animation in loader.css. */
const LEAVE = 1300, FADE = 300

/** Height of the water in the glass, 0 to 1, for the part that is ready. The rest of the glass is filled when the sea is really there. */
export const waterAt = (part: number) => 0.2 + 0.66 * Math.min(1, Math.max(0, part))

export function createLoader({ page, app, water }: Parts) {
  let most = 0, leaving: ReturnType<typeof setTimeout> | undefined
  const shown = () => page.dataset.muat === ''
  const leave = (how: string, after: number) => {
    if (!shown()) return
    page.dataset.muat = how
    delete page.dataset.sebab
    app.inert = false
    leaving = setTimeout(() => delete page.dataset.muat, after)
  }
  return {
    show() {
      clearTimeout(leaving)
      app.inert = true
      if (!shown()) {
        page.dataset.muat = page.dataset.gambar = ''
        delete page.dataset.sebab
      }
      most = 0
      water.setProperty('--f', `${waterAt(0)}`)
    },
    part(part: number) {
      if (!shown() || part <= most) return
      most = part
      water.setProperty('--f', `${waterAt(part)}`)
    },
    /** The sea is there: dive through the door. */
    done: () => leave('siap', LEAVE),
    /** Not needed after all. */
    hide: () => leave('pergi', FADE),
    /** A file did not arrive: offers to load the page again. why: in small letters, for whoever helps. */
    fail(why: string) {
      clearTimeout(leaving)
      app.inert = true
      page.dataset.muat = 'gagal'
      page.dataset.sebab = why
      page.dataset.gambar = ''
    },
  }
}
export type Loader = ReturnType<typeof createLoader>

let one: Loader | undefined
/** The loading screen of this page. */
export function theLoader(): Loader {
  if (one) return one
  const box = document.querySelector<HTMLElement>('.muat')!
  one = createLoader({
    page: document.documentElement, app: document.getElementById('root')!,
    water: box.querySelector<HTMLElement>('.m-tinggi')!.style,
  })
  return one
}
