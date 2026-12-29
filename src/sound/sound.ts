// Sound of the page: the sea, and a water drop for every button. It is on at every visit. Most browsers keep a page silent until
// the first tap, click or key (rolling the wheel does not count), so that is when it starts there; until then the button already
// shows it as on. Who turns it off has silence for as long as the tab is open.
import { useSyncExternalStore } from 'react'
import { load } from '../lib/file.ts'
import { tripProgress } from '../trip/trip.ts'
import type { Ambience } from './ambience.ts'
import { CLICKS, clickFor, onsetOf, pitchFor, startsOn, type Click } from './clicks.ts'

const KEY = 'kilo-laundry-suara'
const STEP = 0.1, AHEAD = 0.35
/** Loudness of the drops, 0 to 1. The sea has its own in ambience.ts. */
const DROP = 0.2
export const canSound = typeof AudioContext !== 'undefined'

/** waits: on, but the browser wants a tap first. */
export type SoundState = 'off' | 'waits' | 'on'
let state: SoundState = 'off'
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
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}
function remember(value: boolean) {
  try {
    sessionStorage.setItem(KEY, value ? 'ya' : 'tidak')
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
}
function tell(value: SoundState) {
  state = value
  for (const listener of listeners) listener()
}
function open() {
  if (context) return context
  context = new AudioContext({ latencyHint: 'balanced' })
  context.addEventListener('statechange', () => context!.state === 'running' && state === 'waits' && void start())
  return context
}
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
    const kitchen = new OfflineAudioContext(1, 1, 44_100), answer = await load(`bunyi/${name}.mp3`)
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
  if (state !== 'on' || !context || !drop) return
  const source = context.createBufferSource(), level = context.createGain()
  source.buffer = drop.buffer
  source.playbackRate.value = pitchFor(tone, Math.random()) * speed
  level.gain.value = DROP
  source.connect(level).connect(context.destination)
  source.start(0, drop.from)
}

async function start() {
  tell('on')
  const woken = open().resume()
  void fetchAll()
  try {
    const code = await import('./ambience.ts')
    ambience ??= code.createAmbience(context!)
    await woken
    if (state !== 'on') return
    ambience.level(1, context!.currentTime)
    run()
    tick()
  } catch (error) {
    console.warn('Sound could not start', error)
    tell('off')
  }
}
/** The button "Suara". Has to run inside a tap or key press. While the sound still waits, this is the tap it waited for. */
export function toggleSound() {
  remember(state !== 'on')
  if (state !== 'on') return void start()
  tell('off')
  sleep()
}

if (canSound) {
  document.addEventListener('visibilitychange', () => {
    if (state !== 'on' || !context) return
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
    tell('waits')
    const signs = ['pointerdown', 'pointerup', 'keydown'] as const
    const wake = ({ target }: Event) => {
      if (state !== 'waits') {
        for (const sign of signs) removeEventListener(sign, wake, true)
        return
      }
      // Escape and the like, or a finger that has just landed, do not count: the browser would keep the sound silent.
      if (navigator.userActivation?.isActive === false) return
      // The button for the sound itself does the same a moment later.
      if (target instanceof Element && target.closest('[data-suara]')) return
      if (navigator.userActivation) return void start()
      // An older browser cannot tell. If it says no, the page keeps listening for the next tap.
      void open().resume()
    }
    for (const sign of signs) addEventListener(sign, wake, true)
    // Everything is fetched when the page has nothing more important to do. A browser that allows sound at once, or one that was
    // tapped while the page was loading, then starts by itself.
    const ready = () => setTimeout(() => {
      void fetchAll()
      if (state === 'waits') open()
    }, 1200)
    if (document.readyState === 'complete') ready()
    else addEventListener('load', ready, { once: true })
  }
}

export const soundState = () => state
export const useSound = () => useSyncExternalStore((listener) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}, soundState)
