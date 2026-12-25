// Phones close a tab in the background to save memory and load it again when somebody comes back from WhatsApp.
// Place, kilos, service and shop are kept for that moment, in this tab only.
import { SERVICES } from '../data/services.ts'
import { SHOPS, type ShopId } from '../data/shops.ts'
import { toKilo } from '../lib/kilo.ts'

const KEY = 'kilo-laundry-kunjungan'
export type Visit = { place: number; kilo: number; shop: ShopId | null; service?: string; chosen?: boolean }

/** Takes only what makes sense from the stored text. */
export function readVisit(text: string | null, shops: readonly string[], services: readonly string[] = []): Partial<Visit> {
  let stored: Record<string, unknown>
  try {
    stored = Object(JSON.parse(text ?? '{}'))
  } catch {
    return {}
  }
  const visit: Partial<Visit> = {}, { place, kilo, shop, service, chosen } = stored
  if (typeof place === 'number' && place >= 0 && place < 8) visit.place = place
  if (typeof kilo === 'number' && toKilo(kilo) === kilo) visit.kilo = kilo
  if (typeof shop === 'string' && shops.includes(shop)) visit.shop = shop as ShopId
  if (typeof service === 'string' && services.includes(service)) visit.service = service
  if (chosen === true) visit.chosen = true
  return visit
}

/** Only a page that is loaded again goes on where it was. A fresh visit starts at the top. */
function resume(): Partial<Visit> {
  try {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (entry?.type === 'navigate' && !(document as { wasDiscarded?: boolean }).wasDiscarded) return {}
    return readVisit(sessionStorage.getItem(KEY), SHOPS.map((s) => s.id), SERVICES.map((s) => s.id))
  } catch {
    return {}
  }
}
export const resumed = typeof document === 'undefined' ? {} : resume()

const current: Visit = { place: 0, kilo: 5, shop: null, ...resumed }
export const note = (part: Partial<Visit>) => void Object.assign(current, part)
export function saveVisit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // No storage: the next visit starts at the top.
  }
}
