// The small water drops of the buttons: which one a button plays, and how. Made with ElevenLabs, cut in public/bunyi.

export const CLICKS = ['tombol', 'menu', 'utama', 'buka', 'tutup'] as const
export type Click = (typeof CLICKS)[number]

/** Sound is on at every visit. Only a visitor who turned it off keeps it off, until the tab is closed. */
export const startsOn = (saved: string | null) => saved !== 'tidak'

/** data-bunyi on the button says it, else its looks do. null: it cannot be used now, or it makes its own sound ("sendiri"). */
export function clickFor(button: Pick<HTMLElement, 'matches' | 'dataset'>): Click | null {
  if (button.matches('[aria-disabled="true"]') || button.dataset.bunyi === 'sendiri') return null
  const own = CLICKS.find((name) => name === button.dataset.bunyi)
  return own ?? (button.matches('.t-kuning') ? 'utama' : button.matches('.menu a, .menu button') ? 'menu' : 'tombol')
}
/** Speed of the sound. chance: 0 to 1, so that ten taps are not ten times the same sound. */
export const pitchFor = (tone: string | undefined, chance: number) => (tone === 'tambah' ? 1.12 : tone === 'kurang' ? 0.89 : 1) * (0.965 + 0.07 * chance)

/** Seconds of silence before the sound: MP3 adds some, and not every browser takes it away again. */
export function onsetOf(samples: Float32Array, rate: number) {
  const first = samples.findIndex((v) => Math.abs(v) > 0.02)
  return Math.max(0, first / rate - 0.002)
}
