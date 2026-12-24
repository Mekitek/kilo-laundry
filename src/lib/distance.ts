import type { LatLng, Shop, ShopId } from '../data/shops.ts'
import { shopStatus } from './hours.ts'

const rad = (deg: number) => (deg * Math.PI) / 180

/** Straight line over the earth, in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export const formatKm = (km: number) =>
  km < 0.95 ? `${Math.max(100, Math.round(km * 10) * 100)} m` : `${km.toFixed(km < 100 ? 1 : 0).replace('.', ',')} km`

/** Nearest shop if we know where the visitor is, else one that is open, else the first. */
export function suggestShop(shops: Shop[], now: Date, here: LatLng | null): ShopId {
  if (here) return shops.reduce((best, s) => (distanceKm(here, s) < distanceKm(here, best) ? s : best)).id
  return (shops.find((s) => shopStatus(s, now).open) ?? shops[0]).id
}

/** False when the place is so rough (accuracy in metres) that another shop could be the nearest one. */
export function tellsApart(shops: Shop[], here: LatLng, accuracy: number): boolean {
  const [first, second] = shops.map((s) => distanceKm(here, s) * 1000).sort((a, b) => a - b)
  // Being wrong by `accuracy` can make one shop that much nearer and the other that much farther.
  return second - first > Math.min(accuracy * 2, 100_000)
}
