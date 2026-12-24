import type { Shop } from '../data/shops.ts'
import { shopStatus } from '../lib/hours.ts'
import { useOrder } from '../state/order.ts'

export function Status({ shop }: { shop: Shop }) {
  const { open, text } = shopStatus(shop, useOrder().now)
  return <span key={text} className="status" data-buka={open}>{text}</span>
}
