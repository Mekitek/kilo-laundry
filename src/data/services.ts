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

/** The shop's own price list, from its order app. */
export const PRICES_DATE = '24 Desember 2026'

/** Per kilo. The first one is chosen when the page opens. Names as the shop writes them, so that a message from the page fits its app. */
export const SERVICES: Service[] = [
  { id: 'regular', name: 'Regular', pricePerKilo: 7000 },
  { id: 'cuci-lipat', name: 'Cuci lipat', pricePerKilo: 5000 },
  { id: 'express', name: 'Express', pricePerKilo: 10_000 },
  { id: 'express-same-day', name: 'Express same day', pricePerKilo: 13_000, finish: '1 hari' },
  { id: 'setrika-saja', name: 'Setrika saja', pricePerKilo: 5000 },
  { id: 'setrika-express', name: 'Setrika express', pricePerKilo: 6000 },
  { id: 'special-treatment', name: 'Special treatment', pricePerKilo: 8000 },
]

/** Per piece. The three titles are ours, for reading: the app of the shop has one long list. */
export const PIECES: { title: string; items: { name: string; price: number }[] }[] = [
  { title: 'Kamar tidur', items: [
    { name: 'Selimut', price: 15_000 },
    { name: 'Bantal', price: 20_000 },
    { name: 'Single 120 x 200', price: 20_000 },
    { name: 'Jumbo 200 x 200', price: 35_000 },
  ] },
  { title: 'Boneka dan tas', items: [
    { name: 'Kecil', price: 10_000 },
    { name: 'Medium', price: 15_000 },
    { name: 'Besar', price: 20_000 },
    { name: 'Jumbo', price: 30_000 },
  ] },
  { title: 'Perawatan', items: [
    { name: 'Special treatment pakaian', price: 8000 },
    { name: 'Special treatment express', price: 10_000 },
    { name: 'Extra charge', price: 6000 },
  ] },
]
