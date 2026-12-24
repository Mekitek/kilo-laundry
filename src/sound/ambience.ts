// The sound of the trip, made in the browser: no recordings. Waves, the drum of the machine, deep water and soft bars.
import { mixAt, type Mix } from './mix.ts'

/** Tones of a Balinese pelog scale, in Hz. */
const TONES = [277.2, 293.7, 329.6, 415.3, 440, 554.4, 587.3]
/** Bars in Bali are tuned in pairs, a few Hz apart. The slow beating between the two is called "ombak", wave. */
const OMBAK = 5.5
/** Quiet: it lies behind the page, nobody should have to reach for the volume. */
const LOUD = 0.14

/** Soft noise with less treble, 5 s, and an end that fades into its own beginning. */
function makeNoise(ctx: BaseAudioContext, random: () => number) {
  const rate = 24_000, length = rate * 5, seam = rate / 2, buffer = ctx.createBuffer(2, length, rate)
  for (let c = 0; c < 2; c++) {
    const raw = new Float32Array(length + seam)
    let a = 0, b = 0, d = 0
    for (let i = 0; i < raw.length; i++) {
      const white = random() * 2 - 1
      a = 0.997 * a + white * 0.029591
      b = 0.985 * b + white * 0.032534
      d = 0.95 * d + white * 0.048056
      raw[i] = (a + b + d + white * 0.05) * 1.6
    }
    const out = buffer.getChannelData(c)
    for (let i = 0; i < length; i++) {
      const k = i < seam ? i / seam : 1
      out[i] = raw[i] * Math.sqrt(k) + (k < 1 ? raw[length + i] * Math.sqrt(1 - k) : 0)
    }
  }
  return buffer
}

export function createAmbience(ctx: BaseAudioContext, random: () => number = Math.random) {
  const range = (a: number, b: number) => a + (b - a) * random()
  const gain = (value: number, to: AudioNode) => {
    const node = ctx.createGain()
    node.gain.value = value
    node.connect(to)
    return node
  }
  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = frequency
    node.Q.value = q
    node.connect(to)
    return node
  }
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -12
  limit.ratio.value = 12
  limit.connect(ctx.destination)
  const master = gain(0, limit)
  // Everything above the water goes through this filter: it closes when the ears go under.
  const air = filter('lowpass', 9000, 0.4, master)

  const steady: AudioScheduledSourceNode[] = [], buffer = makeNoise(ctx, random)
  const noise = (rate: number, ...to: AudioNode[]) => {
    const node = ctx.createBufferSource()
    node.buffer = buffer
    node.loop = true
    node.playbackRate.value = rate
    for (const t of to) node.connect(t)
    node.start(0, random() * 4)
    steady.push(node)
  }
  const hum = (type: OscillatorType, frequency: number, to: AudioNode) => {
    const node = ctx.createOscillator()
    node.type = type
    node.frequency.value = frequency
    node.connect(to)
    node.start()
    steady.push(node)
  }

  // Sea: a deep body, the wash of each wave, and foam that hisses a moment later
  const sea = gain(1, air)
  const body = gain(0.3, sea), wash = gain(0, sea), fizz = gain(0, sea)
  const washTone = filter('bandpass', 900, 0.55, wash)
  // Drum: motor, and water that swings with the turning
  const drum = gain(0, master)
  const slosh = gain(0.2, drum), motor = gain(0.12, filter('lowpass', 210, 0.7, drum))
  hum('triangle', 55, motor)
  hum('sine', 110.7, motor)
  // Under water: pressure in the ears, a murmur that small speakers can play too, and three calm tones
  const deep = gain(0, master)
  const calm = gain(0.06, deep), murmur = gain(0.5, deep)
  hum('sine', 138.6, calm)
  hum('sine', 207.9, calm)
  hum('sine', 277.8, gain(0.5, calm))
  noise(1, filter('lowpass', 380, 0.3, body), filter('bandpass', 520, 0.8, slosh), filter('lowpass', 210, 0.6, gain(0.24, deep)), filter('bandpass', 540, 1.1, murmur))
  noise(0.83, washTone, filter('highpass', 3600, 0.4, fizz))

  // Bars and bubbles ring on in a small echo
  const events = gain(1, air), echo = ctx.createDelay(1), back = gain(0.42, echo)
  echo.delayTime.value = 0.37
  echo.connect(filter('lowpass', 1800, 0.3, back))
  echo.connect(gain(0.5, events))

  const ping = (from: number, to: number, start: number, length: number, loud: number, side: number, wet: number, attack = 0.004) => {
    const osc = ctx.createOscillator(), level = ctx.createGain(), pan = ctx.createStereoPanner()
    osc.frequency.setValueAtTime(from, start)
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.8)
    level.gain.setValueAtTime(0.0001, start)
    level.gain.exponentialRampToValueAtTime(loud, start + attack)
    level.gain.exponentialRampToValueAtTime(0.0001, start + length)
    pan.pan.value = side
    osc.connect(level).connect(pan).connect(events)
    if (wet) pan.connect(gain(wet, echo))
    osc.start(start)
    osc.stop(start + length + 0.02)
  }
  const bubble = (start: number, big: number) => {
    const f = 1500 - big * 1000
    ping(f, f * range(1.35, 1.9), start, 0.05 + big * 0.07, 0.022 + big * 0.03, range(-0.7, 0.7), 0.25)
  }
  const bar = (start: number, tone: number, loud: number, length: number) => {
    const side = range(-0.45, 0.45)
    ping(tone, tone, start, length, loud, side, 0.5, 0.006)
    ping(tone + OMBAK, tone + OMBAK, start, length, loud * 0.8, side, 0, 0.006)
    ping(tone * 2.76, tone * 2.76, start, length * 0.35, loud * 0.16, side, 0, 0.004)
  }
  const thump = (start: number) => {
    const osc = ctx.createOscillator(), level = gain(0, drum)
    osc.frequency.setValueAtTime(range(120, 150), start)
    osc.frequency.exponentialRampToValueAtTime(58, start + 0.16)
    level.gain.setValueAtTime(0, start)
    level.gain.linearRampToValueAtTime(range(0.16, 0.3), start + 0.02)
    level.gain.exponentialRampToValueAtTime(0.0005, start + 0.34)
    osc.connect(level)
    osc.start(start)
    osc.stop(start + 0.36)
  }

  let mix: Mix = mixAt(0), nextBar = 0, nextThump = 0, place = 3
  const glide = (param: AudioParam, value: number, when: number, tau: number) => param.setTargetAtTime(value, when, tau)
  return {
    /** Place of the trip and how high the sea stands under the machine, about -1 to 1. Call about ten times a second. */
    follow(progress: number, heave: number, when: number) {
      mix = mixAt(progress)
      const lift = Math.min(1, Math.max(0, heave * 0.5 + 0.5)), evening = 1 - mix.evening * 0.35
      glide(sea.gain, mix.sea + mix.drum * 0.12 + mix.deep * 0.35, when, 0.18)
      glide(drum.gain, mix.drum, when, 0.18)
      glide(deep.gain, mix.deep, when, 0.25)
      glide(air.frequency, 420 * (9000 / 420) ** mix.air, when, 0.12)
      glide(body.gain, 0.14 + 0.2 * lift, when, 0.5)
      glide(wash.gain, (0.05 + 0.85 * lift * lift) * evening, when, 0.35)
      glide(washTone.frequency, 620 + 1300 * lift, when, 0.45)
      glide(fizz.gain, (0.03 + 0.42 * lift * lift) * evening, when, 0.9)
      glide(murmur.gain, 0.42 + 0.26 * Math.sin(when * 0.7) * Math.sin(when * 0.31 + 1), when, 0.4)
      glide(slosh.gain, 0.5 * (0.5 + 0.5 * Math.sin(when * 2.6)) ** 2 + 0.1, when, 0.12)
    },
    /** Plans the single sounds between two moments. */
    plan(from: number, to: number) {
      const chance = (perSecond: number) => random() < perSecond * (to - from)
      if (chance(0.7 * mix.sea + 0.5 * mix.drum)) bubble(range(from, to), random() * 0.6)
      if (chance(0.7 * mix.deep)) for (let i = 0, n = 2 + Math.floor(random() * 5), at = range(from, to); i < n; i++) bubble((at += range(0.05, 0.17)), 0.3 + random() * 0.7)
      if (mix.drum > 0.4) {
        nextThump = Math.max(nextThump, from)
        while (nextThump < to) {
          thump(nextThump)
          nextThump += range(1.05, 1.5)
        }
      }
      if (nextBar < from) nextBar = from + range(0.4, 1.6)
      if (nextBar >= from && nextBar < to) {
        // Small steps up and down the scale sound like a tune that somebody plays far away.
        place = Math.min(TONES.length - 1, Math.max(0, place + (random() < 0.5 ? -1 : 1) * (random() < 0.7 ? 1 : 2)))
        const quiet = 1 - mix.drum
        if (quiet > 0.3) bar(nextBar, TONES[place] * (mix.deep > 0.5 || mix.evening > 0.5 ? 1 : 2), 0.042 * quiet, range(2.6, 3.8))
        nextBar += random() < 0.35 ? range(0.5, 0.8) : range(2.4, 5.5) - mix.evening * 0.8
      }
    },
    /** 1 = on, 0 = off, with a soft fade. */
    level(on: number, when: number, tau = 0.5) {
      master.gain.cancelScheduledValues(when)
      glide(master.gain, on * LOUD, when, tau)
    },
    stop() {
      for (const node of steady) node.stop()
      limit.disconnect()
    },
  }
}
export type Ambience = ReturnType<typeof createAmbience>

/** Waves for the light version, which has no 3D sea to follow. */
export const heaveAt = (t: number) => Math.exp(Math.sin(t * 0.9) - 1) * 1.1 + Math.exp(Math.sin(t * 0.53 + 2) - 1) * 0.9 - 0.95
