import type { Service } from '../data/services.ts'
import type { Shop } from '../data/shops.ts'
import { formatKilo } from './kilo.ts'
import { estimate, formatRupiah } from './price.ts'

export function orderMessage({ shop, kilo, service }: { shop: Shop; kilo: number; service: Service | null }): string {
  const lines = [`Halo ${shop.name}, saya mau laundry kiloan.`]
  if (service) lines.push(`Layanan: ${service.name}`)
  lines.push(`Berat: sekitar ${formatKilo(kilo)} kg`)
  if (service) lines.push(`Perkiraan di website: ${formatRupiah(estimate(service, kilo, shop.id).total)}`)
  lines.push(service ? 'Kapan bisa saya antar?' : 'Mohon info harganya, ya. Terima kasih.')
  return lines.join('\n')
}

/** For the general buttons. Somebody who has not touched the counter did not order the five kilos that stand there. */
export const generalMessage = ({ chosen, ...order }: Parameters<typeof orderMessage>[0] & { chosen: boolean }) =>
  chosen ? orderMessage(order) : `Halo ${order.shop.name}, saya mau laundry kiloan.\nKapan bisa saya antar?`

/** For things that are paid per piece. The visitor writes on where it ends. */
export const pieceMessage = (shop: Pick<Shop, 'name'>) => `Halo ${shop.name}, saya mau laundry satuan.\nBarangnya: `

/** Local number 0819-... becomes 62819..., the form WhatsApp needs. */
export const waLink = (shop: Pick<Shop, 'phone'>, message: string) =>
  `https://wa.me/${shop.phone.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(message)}`
