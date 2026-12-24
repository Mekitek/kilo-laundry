// Sound on and off. Off until the visitor asks for it: browsers do not allow sound before a tap, and nobody likes a surprise.
import { useSyncExternalStore } from 'react'
import { tripProgress } from '../trip/trip.ts'
import type { Ambience } from './ambience.ts'

const KEY = 'kilo-laundry-suara'
const STEP = 0.1, AHEAD = 0.35
export const canSound = typeof AudioContext !== 'undefined'

let on = false
let context: AudioContext | null = null
let ambience: Ambience | null = null
let heave: (t: number) => number = () => 0
let readSea: () => number | null = () => null
let timer: ReturnType<typeof setInterval> | undefined, rest: ReturnType<typeof setTimeout> | undefined
let planned = 0
const listeners = new Set<() => void>()

/** The 3D sea tells how high the wave under the machine is, so that the wash is heard when it is seen. */
export function followSea(read: () => number | null) {
  readSea = read
  return () => {
    if (readSea === read) readSea = () => null
  }
}

/** The visitor has used the button on this visit or an earlier one. Until then the button shows itself a little. */
export let wasAsked = (() => {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
})()
function remember(value: boolean) {
  wasAsked = true
  try {
    localStorage.setItem(KEY, value ? 'ya' : 'tidak')
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
}
function tell(value: boolean) {
  on = value
  for (const listener of listeners) listener()
}
function tick() {
  if (!context || !ambience || context.state !== 'running') return
  const now = context.currentTime
  ambience.follow(tripProgress(), readSea() ?? heave(now), now)
  planned = Math.max(planned, now)
  ambience.plan(planned, now + AHEAD)
  planned = now + AHEAD
}
function run() {
  clearTimeout(rest)
  clearInterval(timer)
  timer = setInterval(tick, STEP * 1000)
}
/** Lets the sound fade, then puts the sound card to sleep, which saves battery. */
function sleep(after: number) {
  clearTimeout(rest)
  rest = setTimeout(() => {
    clearInterval(timer)
    void context?.suspend()
  }, after)
}

/** Has to run inside a tap or key press. */
export async function setSound(value: boolean) {
  remember(value)
  if (!value) {
    tell(false)
    if (context) ambience?.level(0, context.currentTime, 0.12)
    return sleep(700)
  }
  tell(true)
  context ??= new AudioContext({ latencyHint: 'playback' })
  const woken = context.resume()
  try {
    if (!ambience) {
      const code = await import('./ambience.ts')
      ambience ??= code.createAmbience(context)
      heave = code.heaveAt
    }
    await woken
    if (!on) return
    ambience.level(1, context.currentTime)
    run()
    tick()
  } catch (error) {
    console.warn('Sound could not start', error)
    tell(false)
  }
}

if (canSound) {
  document.addEventListener('visibilitychange', () => {
    if (!on || !context) return
    if (document.hidden) sleep(0)
    else {
      void context.resume()
      run()
    }
  })
  let wanted = false
  try {
    wanted = localStorage.getItem(KEY) === 'ya'
  } catch {
    // No storage, no wish.
  }
  if (wanted) {
    // Chosen on an earlier visit: comes back with the first tap or key.
    const wake = (e: Event) => {
      // Escape and the like do not count as a wish: the browser would keep the sound silent.
      if (navigator.userActivation?.isActive === false) return
      removeEventListener('pointerup', wake)
      removeEventListener('keydown', wake)
      if (!on && !(e.target instanceof Element && e.target.closest('[data-suara]'))) void setSound(true)
    }
    addEventListener('pointerup', wake)
    addEventListener('keydown', wake)
  }
}

export const useSound = () => useSyncExternalStore((listener) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}, () => on)
