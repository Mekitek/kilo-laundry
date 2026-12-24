import { createContext, use } from 'react'
import type { Service } from '../data/services.ts'
import type { LatLng, ShopId } from '../data/shops.ts'

export type LocateState = 'idle' | 'busy' | 'ok' | 'rough' | 'denied' | 'failed'
export type Order = {
  kilo: number
  setKilo: (n: number) => void
  service: Service | null
  setService: (id: string) => void
  shop: ShopId
  setShop: (id: ShopId) => void
  suggested: ShopId
  now: Date
  here: LatLng | null
  locate: () => void
  locateState: LocateState
  /** Shop picker for the general WhatsApp buttons. */
  picking: boolean
  setPicking: (open: boolean) => void
}
export const OrderContext = createContext<Order | null>(null)
export function useOrder(): Order {
  const order = use(OrderContext)
  if (!order) throw new Error('useOrder outside OrderProvider')
  return order
}
