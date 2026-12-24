// Sound of the page: the sea, and a water drop for every button. It is on from the first visit. Most browsers keep a page silent
// until the first tap, click or key, so that is when it starts there. Who turns it off has silence, on later visits too.
import { useSyncExternalStore } from 'react'
import { file } from '../lib/file.ts'
import { tripProgress } from '../trip/trip.ts'
import type { Ambience } from './ambience.ts'
import { CLICKS, clickFor, onsetOf, pitchFor, startsOn, type Click } from './clicks.ts'

const KEY = 'kilo-laundry-suara'
const STEP = 0.1, AHEAD = 0.35
/** Loudness of the drops, 0 to 1. The sea has its own in ambience.ts. */
const DROP = 0.2
export const canSound = typeof AudioContext !== 'undefined'

let on = false
let context: AudioContext | null = null
let ambience: Ambience | null = null
let readSea: () => number | null = () => null, heave = 0
let timer: ReturnType<typeof setInterval> | undefined, rest: ReturnType<typeof setTimeout> | undefined
let planned = 0
const listeners = new Set<() => void>()
const drops: Partial<Record<Click, { buffer: AudioBuffer; from: number }>> = {}

/** The 3D sea tells how high the wave under the machine is, so that the wash is heard when it is seen. */
export function followSea(read: () => number | null) {
  readSea = read
  return () => {
    if (readSea === read) readSea = () => null
  }
}

function saved() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
function remember(value: boolean) {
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
const open = () => (context ??= new AudioContext({ latencyHint: 'balanced' }))
function tick() {
  if (!context || !ambience || context.state !== 'running') return
  const now = context.currentTime
  // While the 3D world is built again the sea stays as high as it was.
  heave = readSea() ?? heave
  ambience.follow(tripProgress(), heave, now)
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
function sleep() {
  if (context) ambience?.level(0, context.currentTime, 0.12)
  clearTimeout(rest)
  rest = setTimeout(() => {
    clearInterval(timer)
    void context?.suspend()
  }, 700)
}

let fetched: Promise<unknown> | undefined
/** Drops and sea, ready before the first tap. A context for files may work without one. */
const fetchAll = () => (fetched ??= Promise.all([
  import('./ambience.ts'),
  ...CLICKS.map(async (name) => {
    const kitchen = new OfflineAudioContext(1, 1, 44_100), answer = await fetch(file(`bunyi/${name}.mp3`))
    const buffer = await kitchen.decodeAudioData(await answer.arrayBuffer())
    drops[name] = { buffer, from: onsetOf(buffer.getChannelData(0), buffer.sampleRate) }
  }),
]).catch((error: unknown) => {
  fetched = undefined
  console.warn('Sound did not arrive', error)
}))

/** One water drop. speed: lower than 1 is deeper. Silent when the sound is off. */
export function playDrop(name: Click, tone?: string, speed = 1) {
  const drop = drops[name]
  if (!on || !context || !drop) return
  const source = context.createBufferSource(), level = context.createGain()
  source.buffer = drop.buffer
  source.playbackRate.value = pitchFor(tone, Math.random()) * speed
  level.gain.value = DROP
  source.connect(level).connect(context.destination)
  source.start(0, drop.from)
}

async function start() {
  tell(true)
  const woken = open().resume()
  void fetchAll()
  try {
    const code = await import('./ambience.ts')
    ambience ??= code.createAmbience(context!)
    await woken
    if (!on) return
    ambience.level(1, context!.currentTime)
    run()
    tick()
  } catch (error) {
    console.warn('Sound could not start', error)
    tell(false)
  }
}
/** The button "Suara". Has to run inside a tap or key press. */
export function setSound(value: boolean) {
  remember(value)
  if (value) return void start()
  tell(false)
  sleep()
}

if (canSound) {
  document.addEventListener('visibilitychange', () => {
    if (!on || !context) return
    if (document.hidden) return sleep()
    void context.resume()
    ambience?.level(1, context.currentTime)
    run()
  })
  document.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest<HTMLElement>('button, a[href], input[type="radio"]') : null
    const name = button && clickFor(button)
    if (name) playDrop(name, button.dataset.nada)
  }, true)
  if (startsOn(saved())) {
    const signs = ['pointerdown', 'pointerup', 'keydown'] as const
    const begin = () => {
      for (const sign of signs) removeEventListener(sign, wake, true)
      if (!on) void start()
    }
    const wake = ({ target }: Event) => {
      // Escape and the like, or a finger that has just landed, do not count: the browser would keep the sound silent.
      if (navigator.userActivation?.isActive === false) return
      // The button for the sound itself does the same a moment later.
      if (target instanceof Element && target.closest('[data-suara]')) return
      begin()
    }
    for (const sign of signs) addEventListener(sign, wake, true)
    // Everything is fetched when the page has nothing more important to do. A browser that allows sound at once then starts by itself.
    const ready = () => setTimeout(() => {
      void fetchAll()
      if (on || !startsOn(saved())) return
      open().addEventListener('statechange', () => context!.state === 'running' && !on && startsOn(saved()) && begin(), { once: true })
    }, 1200)
    if (document.readyState === 'complete') ready()
    else addEventListener('load', ready, { once: true })
  }
}

export const useSound = () => useSyncExternalStore((listener) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}, () => on)
