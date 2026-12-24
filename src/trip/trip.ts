import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { progressAt, sceneAt } from './progress.ts'
import { moveSheets } from './sheets.ts'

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
  let viewport = innerHeight
  const measure = () => {
    const boxes = SCENES.map((id) => document.getElementById(id)?.getBoundingClientRect())
    tops = boxes.map((b) => (b ? b.top + scrollY : 0))
    heights = boxes.map((b) => b?.height ?? 0)
    viewport = innerHeight
  }
  const update = () => {
    progress = progressAt(scrollY, tops, heights, viewport)
    for (const listener of listeners) listener(progress)
    moveSheets()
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
  const main = document.querySelector('main')
  if (main) resized.observe(main)
  if (!opened) {
    opened = true
    // The browser looked for #cabang before the page was there.
    const id = SCENES.find((s) => `#${s}` === location.hash)
    if (id) document.getElementById(id)!.scrollIntoView({ behavior: 'instant' })
  }
  measure()
  update()
  return () => {
    resized.disconnect()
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
