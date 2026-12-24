import type { Service } from '../data/services.ts'
import type { ShopId } from '../data/shops.ts'

/** Price list of one service at one shop. */
export const termsAt = (service: Service, shop: ShopId) => ({ ...service, ...service.perShop?.[shop] })

export function estimate(service: Service, kilo: number, shop: ShopId): { total: number; billed: number } {
  const { pricePerKilo, minKilo = 0, roundTo } = termsAt(service, shop)
  const rounded = roundTo ? Math.ceil(kilo / roundTo) * roundTo : kilo
  const billed = Math.max(minKilo, rounded)
  return { total: Math.round(billed * pricePerKilo), billed }
}

export const formatRupiah = (n: number) => 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')
