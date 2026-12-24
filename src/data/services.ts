import type { ShopId } from './shops.ts'

type Terms = {
  /** Rupiah per kilo. */
  pricePerKilo: number
  /** Smallest weight that is billed. */
  minKilo?: number
  /** Weight is rounded up to this step, 1 = next full kilo. */
  roundTo?: number
  /** For example "2 hari". */
  finish?: string
}
export type Service = Terms & { id: string; name: string; perShop?: Partial<Record<ShopId, Partial<Terms>>> }

/**
 * Only services and prices that the shop has confirmed. Empty = the counter shows kilos only
 * and the WhatsApp message asks for the price. Example:
 * { id: 'cuci-lipat', name: 'Cuci lipat', pricePerKilo: 7000, minKilo: 2 }
 */
export const SERVICES: Service[] = []
