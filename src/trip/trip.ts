import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { note, resumed, saveVisit } from '../state/visit.ts'
import { startGlide } from './glide.ts'
import { progressAt, scrollAt, spotAt } from './progress.ts'
import { placeOf, placeWords, shopPlace, wakeWords } from './spots.ts'
import { createSteps, jumpNeeded, type Way } from './steps.ts'

gsap.registerPlugin(ScrollTrigger)
// The browser bar of a phone slides in and out while scrolling. That must not move the scenes.
ScrollTrigger.config({ ignoreMobileResize: true })

export const SCENES = ['beranda', 'menyelam', 'tabung', 'harga', 'layanan', 'cabang', 'selesai'] as const
export type SceneId = (typeof SCENES)[number]

let progress = 0, spot = 0
const listeners = new Set<(p: number) => void>()
const jumpers = new Set<(way: Way) => Promise<void>>()
let steps: ReturnType<typeof createSteps> | null = null, goTo: (spot: number, behavior?: ScrollBehavior) => void = () => {}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Where the visitor is in the trip, 0 to 7. */
export const tripProgress = () => progress

/** Runs on every scroll step and once at the start. */
export function useTrip(onProgress: (p: number) => void) {
  const latest = useRef(onProgress)
  useEffect(() => {
    latest.current = onProgress
  })
  useEffect(() => {
    const listener = (p: number) => latest.current(p)
    listener(progress)
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }, [])
}

/** The 3D world hides a jump behind water, so that nobody sees the whole trip rush past. It answers when the page may move. */
export function onJump(cover: (way: Way) => Promise<void>) {
  jumpers.add(cover)
  return () => void jumpers.delete(cover)
}

let opened = false

export function startTrip(): () => void {
  let tops: number[] = []
  let heights: number[] = []
  let viewport = innerHeight, length = 0, resting = 0
  const main = document.querySelector('main')!
  const measure = () => {
    const boxes = SCENES.map((id) => document.getElementById(id)?.getBoundingClientRect())
    tops = boxes.map((b) => (b ? b.top + scrollY : 0))
    heights = boxes.map((b) => b?.height ?? 0)
    viewport = innerHeight
    length = main.offsetHeight
  }
  const update = () => {
    progress = progressAt(scrollY, tops, heights, viewport)
    spot = spotAt(scrollY, tops, heights, viewport)
    for (const listener of listeners) listener(progress)
    placeWords(progress)
    clearTimeout(resting)
    resting = window.setTimeout(wakeWords, 110)
  }
  goTo = (spot, behavior = 'instant') => scrollTo({ top: scrollAt(spot, tops, heights, viewport), behavior })
  // A turned phone or a keyboard on the screen makes every scene longer or shorter. The visitor stays in the same one.
  const resize = () => {
    if (main.offsetHeight === length) return
    const same = spot
    measure()
    goTo(same)
    update()
  }
  // The Tab key went to a button of words that are away: go where they stand.
  let returning = false
  const focused = ({ target }: FocusEvent) => {
    if (returning || !(target instanceof Element) || !target.matches(':focus-visible')) return
    update()
    const place = placeOf(target)
    if (place === null) return
    goTo(place)
    update()
  }
  // The back or forward button of the browser.
  const arrive = ({ state }: PopStateEvent) => {
    // Back closes a window that lies over the page, and the page stays where it is.
    document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
    const goal = steps!.arrive(state, here()), quiet = closing
    closing = false
    if (quiet || !goal || Math.abs(goal.place - here()) < 0.02) return
    void travel(goal.way, goal.place, () => {
      goTo(goal.place, jumpers.size || calm() ? 'instant' : 'smooth')
      // The very spot, not the place where the words of the scene stand.
      returning = true
      focusOn(document.getElementById(SCENES[Math.min(SCENES.length - 1, Math.floor(goal.place + 0.1))]))
      returning = false
    })
  }
  const leave = () => {
    note({ place: spot })
    saveVisit()
  }
  const hide = () => {
    if (document.hidden) leave()
  }
  const trigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onRefresh() {
      measure()
      update()
    },
    onUpdate: update,
  })
  // Fonts and opened details change section heights.
  const resized = new ResizeObserver(() => ScrollTrigger.refresh())
  resized.observe(main)
  addEventListener('resize', resize)
  document.addEventListener('focusin', focused)
  const stopGlide = startGlide()
  document.addEventListener('visibilitychange', hide)
  addEventListener('pagehide', leave)
  addEventListener('popstate', arrive)
  measure()
  if (!opened) {
    opened = true
    // Said to ScrollTrigger too: with every refresh it puts back what it found at the start, and the browser would scroll before the water is there.
    ScrollTrigger.clearScrollMemory('manual')
    history.scrollRestoration = 'manual'
    // The browser looked for #cabang before the page was there.
    const id = SCENES.find((s) => `#${s}` === location.hash)
    if (resumed.place !== undefined) goTo(resumed.place)
    else if (id) document.getElementById(id)!.scrollIntoView({ behavior: 'instant' })
  }
  update()
  if (!steps) {
    steps = createSteps(history)
    steps.start(spot)
  }
  return () => {
    clearTimeout(resting)
    resized.disconnect()
    removeEventListener('resize', resize)
    document.removeEventListener('focusin', focused)
    stopGlide()
    document.removeEventListener('visibilitychange', hide)
    removeEventListener('pagehide', leave)
    removeEventListener('popstate', arrive)
    trigger.kill()
  }
}

let travels = 0, heading: number | null = null
/** Where the visitor is, or will be in a moment. */
const here = () => heading ?? spot
/** Of several quick wishes only the last one moves the page. */
async function travel(way: Way, place: number, move: () => void) {
  const mine = ++travels
  heading = place
  await Promise.all([...jumpers].map((cover) => cover(way)))
  if (mine !== travels) return
  heading = null
  move()
  // The words and the 3D world shall know it in this very moment, not one picture later.
  ScrollTrigger.update()
}
/** The title of a scene. The last one has two: one for phones, one for wide windows. */
const focusOn = (scene: Element | null) => [...(scene?.querySelectorAll<HTMLElement>('[tabindex="-1"]') ?? [])].find((title) => title.offsetWidth)?.focus({ preventScroll: true })

/** Brings the card of a shop into view, and says its name to screen readers. Narrow screens show one shop at a time. title: id of its heading. */
export function showShop(i: number, title: string) {
  const place = shopPlace(i, progress, innerWidth)
  if (place === null) return
  goTo(place, calm() ? 'instant' : 'smooth')
  document.getElementById(title)?.focus({ preventScroll: true })
}

let closing = false
/** A window opens over the page. Gives back what to do when it closes. */
export function overPage() {
  steps?.open(here())
  /** byLink: a link of the window was used. Some browsers open it in this very tab, and going back would stop that. */
  return (byLink: boolean) => {
    if (byLink || !steps?.close()) return
    closing = true
    history.back()
  }
}

export async function jumpTo(id: SceneId) {
  const target = document.getElementById(id), scene = SCENES.indexOf(id)
  if (!target) return
  const show = (behavior: ScrollBehavior) => {
    target.scrollIntoView({ behavior: calm() ? 'instant' : behavior })
    focusOn(target)
  }
  if (!jumpNeeded(here(), scene)) return heading === null ? show('smooth') : undefined
  steps?.jump(id, scene, here())
  await travel('up', scene, () => show(jumpers.size ? 'instant' : 'smooth'))
}
