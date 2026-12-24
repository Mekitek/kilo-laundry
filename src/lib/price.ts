import type { Service } from '../data/services.ts'
import type { ShopId } from '../data/shops.ts'
import { formatKilo } from './kilo.ts'

/** Price list of one service at one shop. */
export const termsAt = (service: Service, shop: ShopId) => ({ ...service, ...service.perShop?.[shop] })

export function estimate(service: Service, kilo: number, shop: ShopId): { total: number; billed: number } {
  const { pricePerKilo, minKilo = 0, roundTo } = termsAt(service, shop)
  const rounded = roundTo ? Math.ceil(kilo / roundTo) * roundTo : kilo
  const billed = Math.max(minKilo, rounded)
  return { total: Math.round(billed * pricePerKilo), billed }
}

export const formatRupiah = (n: number) => 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')

/** Smallest weight and finish time at this shop, as far as they are known. */
export function termsText(service: Service, shop: ShopId): string {
  const { minKilo, finish } = termsAt(service, shop)
  return [minKilo && `mulai ${formatKilo(minKilo)} kg`, finish && `selesai ${finish}`].filter(Boolean).join(', ')
}

/** Lowest price per kilo of the whole list, for "mulai Rp ...". */
export function cheapest(services: Service[]): number | null {
  const all = services.flatMap((s) => [s.pricePerKilo, ...Object.values(s.perShop ?? {}).map((terms) => terms.pricePerKilo ?? s.pricePerKilo)])
  return all.length ? Math.min(...all) : null
}
