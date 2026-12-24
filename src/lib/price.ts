import type { Service } from '../data/services.ts'
import type { Shop, ShopId } from '../data/shops.ts'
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

/** One line for a label: price, smallest weight and finish time at this shop. */
export function priceText(service: Service, shop: Pick<Shop, 'id' | 'name'>): string {
  const { pricePerKilo, minKilo, finish } = termsAt(service, shop.id)
  return [
    `${formatRupiah(pricePerKilo)} per kilo${service.perShop ? ` di ${shop.name}` : ''}`,
    minKilo && `mulai ${formatKilo(minKilo)} kg`,
    finish && `selesai ${finish}`,
  ].filter(Boolean).join(', ')
}
