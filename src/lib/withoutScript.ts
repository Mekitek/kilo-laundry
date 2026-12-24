import { PIECES, PRICES_DATE, SERVICES } from '../data/services.ts'
import { SHOPS } from '../data/shops.ts'
import { formatRupiah } from './price.ts'
import { waLink } from './whatsapp.ts'

const safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const list = (title: string, rows: [string, number][]) =>
  `<h2>${safe(title)}</h2><dl>${rows.map(([name, price]) => `<div><dt>${safe(name)}</dt><dd>${formatRupiah(price)}</dd></div>`).join('')}</dl>`

/** The facts as a plain page, for a phone that opens the file in a viewer that runs no scripts. Goes into <noscript>. */
export const withoutScript = () => [
  '<h1>Kilo Laundry</h1><p>Laundry kiloan di Denpasar, dua cabang. Versi 3D halaman ini perlu dibuka di browser, misalnya Chrome.</p>',
  ...SHOPS.map((shop) => `<h2>${safe(shop.name)}</h2><p>${safe(shop.street)}, ${safe(shop.area)}<br>${shop.hoursText.map(safe).join('<br>')}<br><a href="${safe(waLink(shop, `Halo ${shop.name}, saya mau laundry.`))}">WhatsApp ${shop.phone}</a> &middot; <a href="${safe(shop.maps)}">Google Maps</a></p>`),
  list('Cuci dan setrika, per kilo', SERVICES.map((s) => [s.name, s.pricePerKilo])),
  ...PIECES.map((group) => list(`${group.title}, per satuan`, group.items.map((item) => [item.name, item.price]))),
  `<p>Harga per ${PRICES_DATE}. Berat dan harga pasti dihitung di toko.</p>`,
].join('')
