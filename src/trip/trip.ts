import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { note, resumed, saveVisit } from '../state/visit.ts'
import { startGlide } from './glide.ts'
import { progressAt, sceneAt, scrollAt } from './progress.ts'
import { placeOf, placeWords } from './spots.ts'

gsap.registerPlugin(ScrollTrigger)
// The browser bar of a phone slides in and out while scrolling. That must not move the scenes.
ScrollTrigger.config({ ignoreMobileResize: true })

export const SCENES = ['beranda', 'menyelam', 'tabung', 'harga', 'layanan', 'cabang', 'selesai'] as const
export type SceneId = (typeof SCENES)[number]

let progress = 0
const listeners = new Set<(p: number) => void>()
const jumpers = new Set<() => Promise<void>>()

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

/** The 3D world can cover the screen before a jump, so that nobody sees the whole trip rush past. */
export function onJump(cover: () => Promise<void>) {
  jumpers.add(cover)
  return () => void jumpers.delete(cover)
}

let opened = false

export function startTrip(): () => void {
  let tops: number[] = []
  let heights: number[] = []
  let viewport = innerHeight, length = 0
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
    for (const listener of listeners) listener(progress)
    placeWords(progress)
  }
  const goTo = (place: number, past = 0) => scrollTo({ top: scrollAt(place, tops, heights, viewport) + past, behavior: 'instant' })
  // A turned phone or a keyboard on the screen makes every scene longer or shorter. The visitor stays in the same one.
  const resize = () => {
    if (main.offsetHeight === length) return
    const place = progress, past = place < SCENES.length ? 0 : Math.max(0, scrollY - scrollAt(place, tops, heights, viewport))
    measure()
    goTo(place, past)
    update()
  }
  // The Tab key went to a button of words that are away: go where they stand.
  const focused = ({ target }: FocusEvent) => {
    if (!(target instanceof Element) || !target.matches(':focus-visible') || !target.closest('[data-mode="3d"]')) return
    update()
    const place = placeOf(target)
    if (place === null) return
    goTo(place)
    update()
  }
  const leave = () => {
    note({ place: progress })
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
  measure()
  if (!opened) {
    opened = true
    history.scrollRestoration = 'manual'
    // The browser looked for #cabang before the page was there.
    const id = SCENES.find((s) => `#${s}` === location.hash)
    if (resumed.place !== undefined) goTo(resumed.place)
    else if (id) document.getElementById(id)!.scrollIntoView({ behavior: 'instant' })
  }
  update()
  return () => {
    resized.disconnect()
    removeEventListener('resize', resize)
    document.removeEventListener('focusin', focused)
    stopGlide()
    document.removeEventListener('visibilitychange', hide)
    removeEventListener('pagehide', leave)
    trigger.kill()
  }
}

/** 3D and light have different heights. Call right after switching, before the browser paints. */
export function keepPlace() {
  const i = sceneAt(progress)
  scrollTo({ top: i ? document.getElementById(SCENES[i])!.getBoundingClientRect().top + scrollY : 0, behavior: 'instant' })
}

export async function jumpTo(id: SceneId) {
  const target = document.getElementById(id)
  if (!target) return
  const covers = [...jumpers]
  await Promise.all(covers.map((cover) => cover()))
  target.scrollIntoView({ behavior: covers.length || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  target.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
  history.replaceState(null, '', `#${id}`)
}
