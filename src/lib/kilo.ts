export const MIN_KILO = 1
export const MAX_KILO = 30
export const STEP_KILO = 0.5

/** Reads "5,5", "5.5" or "5,5 kg". Anything else gives null. */
export function parseKilo(text: string): number | null {
  const found = /^\s*(\d{1,4}(?:[.,]\d{1,3})?)\s*(?:kg|kilo)?\s*$/i.exec(text)
  return found ? Number(found[1].replace(',', '.')) : null
}

/** Nearest half kilo inside the allowed range. */
export function toKilo(n: number, min = MIN_KILO): number {
  if (Number.isNaN(n)) return min
  const snapped = Math.round(n / STEP_KILO) * STEP_KILO
  return Math.min(MAX_KILO, Math.max(min, snapped))
}

export const formatKilo = (n: number) => String(n).replace('.', ',')

/** Somebody asked for more than the control can show, and it still stands at the most. */
export const overMax = (asked: number | null, kilo: number) => asked !== null && asked > MAX_KILO && kilo === MAX_KILO
