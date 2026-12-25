import { useEffect, useRef, useState } from 'react'
import { SHOPS } from '../data/shops.ts'
import { createFlood } from '../lib/flood.ts'
import { createGuard, createSharpness, findSharpness, leastFps, mayRise, sharpLimits } from '../lib/guard.ts'
import { shopStatus } from '../lib/hours.ts'
import { formatKilo, toKilo } from '../lib/kilo.ts'
import { knobTurn } from '../lib/knob.ts'
import { startLevel } from '../lib/level.ts'
import { createPacer, createQuiet, flow, handFlow, skipFrame } from '../lib/pace.ts'
import { createRestarts, LIGHT_KEY, MOST_LIGHT, readLight, type Blow } from '../lib/restart.ts'
import { theLoader } from '../loader/loader.ts'
import { estimate, formatRupiah } from '../lib/price.ts'
import { followSea, playDrop } from '../sound/sound.ts'
import { useOrder } from '../state/order.ts'
import { knobLive } from '../trip/progress.ts'
import { onJump, tripProgress } from '../trip/trip.ts'
import type { Free, Input, Level, PointName, World } from '../world/world.ts'
import { createHangs } from './hang.ts'
import { createLenses } from './lenses.ts'
import { BIG } from '../lib/bubble.ts'
import { createTies, gust, ropeLine, tieRopes } from '../lib/hang.ts'
import { pageSize } from '../lib/lens.ts'
import { createStir, inCanvas } from '../lib/words.ts'
import { createStandIn } from './standin.ts'
import { createWords } from './words.ts'

/** Phones get lighter shapes: less to load and less to draw. */
const MODELS: Record<Level, string> = { full: 'models.kl', phone: 'models-hp.kl' }
const TOUCHABLE = 'a, button, input, select, label, summary, dialog, .lembar, .rambu, .menu, .kaki'
const PIXELS_PER_KILO = 20
/** Phones find out how sharp they can be at this many dots, not at the most: a chip with little memory would stop right there. */
const TRY_AT = 1.5
/** What went wrong in this visit, for the card (NoSea.tsx). */
const story: string[] = []
function keptLight() {
  try {
    return readLight(sessionStorage.getItem(LIGHT_KEY))
  } catch {
    return 0
  }
}
function keepLight(light: number) {
  try {
    sessionStorage.setItem(LIGHT_KEY, String(light))
  } catch {
    // No storage: a page that is loaded again starts as planned.
  }
}
type Load = typeof import('../world/world.ts')
type Shapes = Awaited<ReturnType<Load['loadShapes']>>
/** Kept: a world that is built again does not load everything again. */
const loading: Partial<Record<Level, Promise<[Load, Shapes]>>> = {}
const load = (level: Level) => (loading[level] ??= Promise.all([
  import('../world/world.ts').then(async (code) => [code, await code.loadShapes(MODELS[level], (part) => theLoader().part(0.1 + part * 0.4))] as [Load, Shapes]),
  // Without it the numbers on the machine are plain. That is no reason to stay away.
  document.fonts.load('400 150px Getai', '0123456789,KG').catch(() => {}),
]).then(([loaded]) => loaded, (error) => {
  delete loading[level]
  throw error
}))


/** Part of the screen that the card of a section leaves free, once that section stands still. */
function freeBeside(selector: string, w: number, h: number): Free {
  const card = document.querySelector<HTMLElement>(selector)
  if (!card) return { x: 0, y: 0, w: 1, h: 1 }
  // Its place on the panel, not where it is drawn: it may be on its way up or down.
  const { offsetLeft: left, offsetTop: top, offsetWidth } = card, right = left + offsetWidth
  if (offsetWidth > w * 0.6) { // card across the screen: free above it
    const free = Math.max(0.16, (top - 8) / h)
    return { x: 0, y: 1 - free, w: 1, h: free }
  }
  const before = left > w - right, from = before ? 0 : right, to = before ? left : w
  // A phone on its side has the menu there too.
  const { offsetLeft, offsetWidth: wide, offsetTop } = document.querySelector<HTMLElement>('.menu')!, high = offsetLeft >= from && offsetLeft + wide <= to ? offsetTop / h : 1
  return { x: (from + to) / w - 1, y: 1 - high, w: (to - from) / w, h: high }
}

/** A copy of the picture on the canvas. Must run right after it was drawn. It fades out when it is taken away. */
function copyOf(canvas: HTMLCanvasElement) {
  const copy = document.createElement('canvas')
  copy.className = 'kanvas foto'
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d')!.drawImage(canvas, 0, 0)
  canvas.after(copy)
  return { remove: () => void copy.animate({ opacity: [1, 0] }, 450).finished.finally(() => copy.remove()) }
}

/** After a stop the graphics chip needs a moment, and a page in the background gets none at all. */
async function whenReady(wait: number) {
  if (!wait) return
  do {
    if (document.hidden) await new Promise((done) => document.addEventListener('visibilitychange', done, { once: true }))
    await new Promise((done) => setTimeout(done, wait))
  } while (document.hidden)
}

/** onStop: this device cannot show the 3D world, at least not now. */
export function Stage({ onStop }: { onStop: (why: string) => void }) {
  const holder = useRef<HTMLDivElement>(null)
  const [standIn] = useState(createStandIn)
  const order = useOrder()
  const latest = useRef({ order, onStop })
  useEffect(() => {
    latest.current = { order, onStop }
  })
  const [restarts] = useState(createRestarts), [attempt, setAttempt] = useState({ wait: 0 }), [light, setLight] = useState(keptLight)
  const [level, setLevel] = useState(() => light ? 'phone' : startLevel({ coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, cores: navigator.hardwareConcurrency }))
  const [tall, setTall] = useState(() => innerWidth / innerHeight < 0.85)

  useEffect(() => {
    const box = holder.current!
    const canvas = document.createElement('canvas')
    canvas.className = 'kanvas'
    canvas.setAttribute('aria-hidden', 'true')
    const limits = sharpLimits(level, devicePixelRatio, light), guard = createGuard(() => sharpness.room && mayRise(level, sharpness.now), () => leastFps(level, sharpness.now)), quiet = createQuiet(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, pacer = createPacer()
    // A new size empties the canvas, so it is set right before the next picture is drawn, never after one.
    let world: World | null = null, stopped = false, frame = 0, newSize = false
    /** Where the button on the bubble is. */
    let hole: number[] = []
    /** What the guard asks for. It waits until the page stands still. */
    let wish: 'softer' | 'rescue' | 'sharper' | null = null
    let sharpness = createSharpness(level === 'phone' ? Math.min(TRY_AT, limits.most) : limits.most, limits)
    let time = 4, last = 0, p = tripProgress(), kilo = latest.current.order.kilo, width = 0, height = 0
    const lean = { x: 0, y: 0 }, hangs = createHangs(calm), lenses = createLenses(hangs.hungOf)
    const flood = createFlood(), titles = createWords(), stir = createStir(), ties = createTies()
    let drag: { id: number; x: number; y: number; raw: number } | null = null
    /** A finger that lies on the bubble. */
    let finger: { id: number; at: readonly [number, number] } | null = null
    let mouse: { clientX: number; clientY: number } | null = null, seen = -1
    let push = false, lost = false, failed = false, place: ReturnType<World['info']>['place'] = 'sea'
    /** The world stopped or did not start: build it again, until there is no more hope. */
    const again = (blow: Blow, what: string, giveUp: () => void) => {
      // One world fails once, also when it says so twice.
      if (stopped || failed) return
      failed = true
      const line = `${blow} ${light}: ${what}`
      if (story.at(-1) !== line) story.push(line)
      const { wait, lighter, stop } = restarts(blow, Date.now())
      if (lighter && light < MOST_LIGHT) {
        keepLight(light + 1)
        setLight(light + 1)
      }
      if (lighter) setLevel('phone')
      if (stop) return giveUp()
      setAttempt({ wait })
    }

    let wind = 0
    const dry = () => void delete document.documentElement.dataset.banjir
    const pageOf = (name: PointName) => {
      const at = world!.point(name)
      return at && ([((at.x + 1) / 2) * width, ((1 - at.y) / 2) * height] as const)
    }
    let free: Parameters<World['resize']>[3] | null = null
    const measure = () => {
      hangs.fresh()
      ;({ width, height } = pageSize(canvas, window))
      free = { counter: freeBeside('#harga .lembar', width, height), end: freeBeside('#selesai .lembar', width, height) }
      world?.resize(width, height, sharpness.now, free)
      // Always as fine as they can ever get. Drawing all titles again for every step of the sharpness stops the page.
      const pictures = world && titles.make(limits.most)
      if (pictures) {
        try {
          world!.setWords(pictures)
        } catch (error) {
          console.warn('titles stay plain text', error)
          titles.drop()
        }
      }
      // A keyboard on the screen makes it low for a moment. That is no reason to build the world again.
      if (!document.activeElement?.closest('.angka')) setTall(innerWidth / innerHeight < 0.85)
    }
    const at = (e: { clientX: number; clientY: number }) => [(e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2] as const
    const onStage = (target: EventTarget | null) => target instanceof Element && !target.closest(TOUCHABLE)
    const onKnob = (e: { clientX: number; clientY: number }) => !!world && knobLive(p) && world.knobAt(...at(e))
    const input = (dt = 0): Input => {
      const now = performance.now(), held = hangs.held(), places = titles.places(now), stroke = stir.take(places), written = inCanvas(sharpness.now, devicePixelRatio, stir)
      titles.air(written && !!canvas.dataset.siap)
      const { order: o } = latest.current, price = o.service && estimate(o.service, o.kilo, o.shop)
      return {
        progress: p, kilo, lean, push, finger: finger && finger.at, hand: handFlow(calm), flood: flood.now, keep: flood.wanted, calm, words: { places: written ? places : [], stroke, steps: stir.pass(dt * handFlow(calm)), strength: stir.strength }, lenses: lenses(now),
        ropes: tieRopes(held, ties.at(held.length > 0, () => (world ? [pageOf('ringA'), pageOf('ringB')] : [])), width).map(({ points, sags }) => ropeLine(points, sags)), display: { kilo: `${formatKilo(o.kilo)} KG`, line: price ? formatRupiah(price.total) : '' },
        open: [shopStatus(SHOPS[0], o.now).open, shopStatus(SHOPS[1], o.now).open],
      }
    }

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (!world || (level === 'phone' && skipFrame(now - last)) || !pacer.draw(now)) return
      const real = last ? (now - last) / 1000 : 0.016, dt = Math.min(0.05, real)
      last = now
      if (wish && quiet.now(now)) {
        sharpness[wish]()
        wish = null
        pacer.fresh()
        if (free) world.resize(width, height, sharpness.now, free)
      }
      if (newSize) {
        newSize = false
        measure()
      }
      time += dt * flow(place, calm)
      const { order: o } = latest.current
      const goal = tripProgress()
      // In real time, also on a slow device: the new words come by the clock.
      flood.pass(Math.min(0.2, real))
      if (!flood.now && !flood.wanted) dry()
      const before = p
      p = Math.abs(goal - p) > 1.2 || flood.now ? goal : p + (goal - p) * (1 - Math.exp(-dt * 9))
      wind = gust(wind, flood.now ? 0 : p - before, dt)
      hangs.frame(dt, Math.abs(wind) < 0.004 ? 0 : wind)
      kilo += (o.kilo - kilo) * (1 - Math.exp(-dt * 14))
      if (Math.abs(goal - p) > 1e-4) quiet.move(now)
      world.frame(time, dt, input(dt))
      hangs.show()
      flood.kept()
      if (place !== world.info().place) {
        place = world.info().place
        pacer.again(now)
      }
      if (p > 5.7) {
        // Set on the button itself: on the root of the page it would restyle everything in every picture.
        const spot = world.point('bubble'), button = document.querySelector<HTMLElement>('.gelembung'), style = button?.style
        if (spot && style) {
          // The panel moves up when the foot of the page comes, the bubble does not.
          const top = button!.parentElement!.getBoundingClientRect().top
          const next = [((spot.x + 1) / 2) * width, ((1 - spot.y) / 2) * height - top, spot.unit * height * BIG]
          // It cannot be seen, only pressed. A new layout of the page for a pixel or two is not worth it.
          if (next.some((n, i) => Math.abs(n - (hole[i] ?? 1e5)) > 3)) {
            hole = next
            for (const [i, name] of ['--x', '--y', '--besar'].entries()) style.setProperty(name, `${next[i].toFixed(1)}px`)
          }
        }
      }
      // Asked in every scene: a visitor who left during a burst must not hear its stamp when coming back.
      if (world.landed() && p > 6) playDrop('tutup', undefined, 0.6)
      if (p !== seen) {
        seen = p
        point()
      }
      const says = document.hidden || wish ? null : guard(real)
      if (level === 'full' && (says === 'least' || (says === 'softer' && sharpness.lowest))) setLevel('phone')
      else if (says) {
        wish = says === 'least' ? 'rescue' : says
        quiet.ask(now)
      }
    }

    /** The look of the mouse. Also while the page scrolls under a mouse at rest. */
    const point = () => {
      const look = !push || !mouse || !world ? '' : onKnob(mouse) ? 'grab' : world.bubbleAt(...at(mouse)) ? 'pointer' : ''
      if (look !== document.body.style.cursor) document.body.style.cursor = look
    }
    const down = (e: PointerEvent) => {
      hangs.tap(e.target, e.clientX)
      if (!world || !onStage(e.target)) return
      stir.tap(e.clientX, e.clientY)
      const [x, y] = at(e)
      if (onKnob(e)) {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, raw: latest.current.order.kilo }
        document.body.dataset.putar = 'ya'
      } else world.touch(x, y, 0.17)
      if (e.pointerType !== 'mouse' && world.bubbleAt(x, y)) finger = { id: e.pointerId, at: [x, y] }
    }
    // Not when the finger goes down: it may only want to scroll.
    const click = (e: MouseEvent) => {
      if (!world || !(e.target instanceof Element)) return
      const button = e.target.closest('.gelembung')
      if (!button && !onStage(e.target)) return
      const what = button ? world.pop() : world.pop(...at(e))
      if (what) playDrop(what === 'pop' ? 'buka' : 'tombol', undefined, what === 'pop' ? 1.25 : 1.5)
    }
    const move = (e: PointerEvent) => {
      if (!world) return
      if (drag?.id === e.pointerId) {
        const knob = world.point('knob')
        if (!knob) return
        const from = { x: drag.x - ((knob.x + 1) / 2) * width, y: drag.y - ((1 - knob.y) / 2) * height }
        drag.raw = Math.min(31, Math.max(0, drag.raw + knobTurn(from, { x: e.clientX - drag.x, y: e.clientY - drag.y }) / PIXELS_PER_KILO))
        drag.x = e.clientX
        drag.y = e.clientY
        latest.current.order.setKilo(toKilo(drag.raw))
        return
      }
      if (finger?.id === e.pointerId) finger.at = at(e)
      if (e.pointerType !== 'mouse') return
      stir.move(e.clientX, e.clientY)
      hangs.brush(e.target, e.movementX, e.movementY)
      const [x, y] = at(e)
      lean.x = x
      lean.y = y
      push = onStage(e.target)
      mouse = { clientX: e.clientX, clientY: e.clientY }
      point()
    }
    const leave = () => {
      push = false
      point()
      stir.lift()
    }
    // A finger that scrolls stirs the words on its way.
    const swipe = (e: TouchEvent) => stir.move(e.touches[0].clientX, e.touches[0].clientY)
    const release = (e: PointerEvent) => {
      if (finger?.id === e.pointerId) finger = null
      if (drag?.id !== e.pointerId) return
      drag = null
      delete document.body.dataset.putar
    }
    // A finger on the knob turns it and must not scroll the page.
    const hold = (e: TouchEvent) => {
      const finger = e.touches[0]
      if (e.touches.length === 1 && onStage(e.target) && onKnob(finger)) e.preventDefault()
    }
    const stop = (error?: unknown) => {
      lost = true
      const refused = error instanceof Error && error.name === 'Refused'
      again(document.hidden ? 'away' : refused ? 'refused' : canvas.dataset.siap ? 'run' : 'start', error instanceof Error ? error.message : 'context lost', () => latest.current.onStop(story.slice(-6).join(' | ').slice(0, 400)))
    }
    const gone = () => stop()

    const loader = theLoader()
    if (standIn.empty()) loader.show()
    const unwatch = titles.watch(() => void (newSize = true))
    const undoSea = followSea(() => world?.heave() ?? null)
    const undoJump = onJump((way) => new Promise((done) => {
      if (!world || !canvas.dataset.siap) return done()
      // styles.css lets the new words wait until the water has passed them.
      document.documentElement.dataset.banjir = way
      ties.leave()
      flood.ask(way, done)
      // No pictures are drawn in a hidden tab.
      setTimeout(flood.skip, 400)
    }))
    const ready = whenReady(attempt.wait).then(() => load(level)).catch((error: unknown) => {
      console.warn('a file of the 3D world did not arrive', error)
      again('refused', String(error), () => loader.fail(String(error)))
    })
    ready.then(async (loaded) => {
      if (!loaded || stopped) return
      const [code, shapes] = loaded
      box.prepend(canvas)
      canvas.addEventListener('webglcontextlost', gone)
      const made = await code.createWorld(canvas, shapes, level, innerWidth / innerHeight, (part) => theLoader().part(0.5 + part * 0.45), () => stopped, calm, light)
      world = made
      if (import.meta.env.DEV) Object.assign(window, { world })
      measure()
      p = tripProgress()
      await made.warm(input())
      if (stopped) return
      // Chosen before anybody sees the scene, so the picture does not get softer in front of the visitor.
      const fits = light === MOST_LIGHT ? limits.least : await findSharpness((dots, awake) => made.pace(input(), dots, awake), limits, sharpness.now)
      if (stopped) return
      if (!fits && level === 'full') return setLevel('phone')
      sharpness = createSharpness(fits ?? limits.least, limits)
      if (!fits) sharpness.rescue()
      measure()
      p = tripProgress()
      frame = requestAnimationFrame(draw)
      made.frame(time, 0.016, input())
      canvas.dataset.siap = 'ya'
      titles.air(inCanvas(sharpness.now, devicePixelRatio, stir))
      standIn.arrive()
      loader.done()
    }).catch((error: unknown) => {
      if (stopped) return
      console.warn('3D could not start', error)
      stop(error)
    })

    const sizes = new ResizeObserver(() => void (newSize = true))
    sizes.observe(box)
    for (const card of document.querySelectorAll('#harga .lembar, #selesai .lembar')) sizes.observe(card)
    addEventListener('pointerdown', down)
    addEventListener('click', click)
    addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
    addEventListener('touchstart', hold, { passive: false })
    addEventListener('touchmove', swipe, { passive: true })
    addEventListener('touchend', stir.lift)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      flood.skip()
      dry()
      undoJump()
      undoSea()
      unwatch()
      sizes.disconnect()
      removeEventListener('pointerdown', down)
      removeEventListener('click', click)
      removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      removeEventListener('pointerup', release)
      removeEventListener('pointercancel', release)
      removeEventListener('touchstart', hold)
      removeEventListener('touchmove', swipe)
      removeEventListener('touchend', stir.lift)
      canvas.removeEventListener('webglcontextlost', gone)
      document.body.style.cursor = ''
      delete document.body.dataset.putar
      if (world && canvas.dataset.siap && !lost) {
        // Without words and rope: the page moves on over this picture.
        const still = input()
        world.frame(time, 0, { ...still, words: { ...still.words, places: [] }, ropes: [] })
        standIn.leave(copyOf(canvas))
      }
      titles.air(false)
      hangs.stop()
      world?.dispose()
      canvas.remove()
    }
  }, [level, light, tall, attempt, standIn, restarts])

  return (
    <>
      <div className="laut-awal" aria-hidden="true" />
      <div ref={holder} className="kanvas" />
    </>
  )
}
