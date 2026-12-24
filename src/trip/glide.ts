// One click of the wheel is a jump of 100 pixels. Here it becomes a short ride: the page follows on a soft spring.
// Fingers are left to the browser, they are smooth already.

/** How stiff the spring is. 11: half of the way after 0.15 s, all of it after half a second. */
const PULL = 11

export type Ride = { at: number; speed: number }
/** Where the page is dt seconds later. The exact spring, so slow and fast screens get the same ride. */
export function glide({ at, speed }: Ride, goal: number, dt: number): Ride {
  const off = at - goal, push = speed + PULL * off, fade = Math.exp(-PULL * dt)
  const next = { at: goal + (off + push * dt) * fade, speed: (speed - PULL * push * dt) * fade }
  return Math.abs(next.at - goal) < 0.3 && Math.abs(next.speed) < 8 ? { at: goal, speed: 0 } : next
}

type Turn = Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'shiftKey'>
/** Pixels one turn of the wheel asks for. 0: not ours, the browser zooms or goes sideways. */
export function wheelPixels({ deltaX, deltaY, deltaMode, ctrlKey, shiftKey }: Turn, view: number): number {
  if (ctrlKey || shiftKey || Math.abs(deltaX) > Math.abs(deltaY)) return 0
  return Math.round(deltaY * [1, 100 / 3, view * 0.9][deltaMode])
}
/** The same for keys that scroll. */
export function keyPixels(key: string, shift: boolean, view: number): number {
  const page = Math.round(view * 0.9)
  return { ArrowDown: 100, ArrowUp: -100, PageDown: page, PageUp: -page, ' ': shift ? -page : page }[key] ?? 0
}

/** Something under the pointer that scrolls by itself, or a window over the page. */
const ownScroll = (target: EventTarget | null) => target instanceof Element && !!target.closest('dialog, select, textarea')

export function startGlide(): () => void {
  let ride: Ride = { at: 0, speed: 0 }, goal = 0, frame = 0, last = 0
  const step = (now: number) => {
    // Somebody else moved the page: a link, the scroll bar, a finger. Theirs counts.
    if (Math.abs(scrollY - ride.at) > 2) return void (frame = 0)
    ride = glide(ride, goal, Math.min(0.1, (now - last) / 1000))
    last = now
    scrollTo({ top: ride.at, behavior: 'instant' })
    frame = ride.at === goal ? 0 : requestAnimationFrame(step)
  }
  const go = (pixels: number) => {
    if (!frame) {
      ride = { at: scrollY, speed: 0 }
      goal = scrollY
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    goal = Math.min(document.documentElement.scrollHeight - innerHeight, Math.max(0, goal + pixels))
  }
  const wheel = (e: WheelEvent) => {
    const pixels = e.defaultPrevented || ownScroll(e.target) || document.querySelector('dialog[open]') ? 0 : wheelPixels(e, innerHeight)
    if (!pixels) return
    e.preventDefault()
    go(pixels)
  }
  const key = (e: KeyboardEvent) => {
    const pixels = e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]') ? 0 : keyPixels(e.key, e.shiftKey, innerHeight)
    const { target } = e
    if (!pixels || (target instanceof Element && target.closest(e.key === ' ' ? 'input, select, textarea, button, a, summary, label' : 'input, select, textarea'))) return
    e.preventDefault()
    go(pixels)
  }
  addEventListener('wheel', wheel, { passive: false })
  addEventListener('keydown', key)
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('wheel', wheel)
    removeEventListener('keydown', key)
  }
}
