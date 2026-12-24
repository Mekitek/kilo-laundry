import { SERVICES } from '../data/services.ts'
import { SHOPS } from '../data/shops.ts'
import { firstPrice } from '../lib/price.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import { useOrder } from '../state/order.ts'
import { Chat } from './icons.tsx'
import { Roll } from './Roll.tsx'
import { Status } from './Status.tsx'

/** Instead of the page, when the device cannot show 3D at all. Nobody with laundry shall stand before a closed door. */
export function NoSea() {
  const { kilo, service } = useOrder(), price = firstPrice(SERVICES)
  return (
    <main className="tanpa-laut">
      <div className="kaca">
        <h1>Lautnya belum bisa tampil.</h1>
        <p>Halaman Kilo Laundry ini 3D, dan browser ini tidak bisa menampilkannya. Coba muat ulang, atau buka di Chrome terbaru.</p>
        <button type="button" className="tombol t-garis" onClick={() => location.reload()}><Roll>Muat ulang</Roll></button>
        <p>Pesan laundry tetap bisa lewat WhatsApp{price ? `, ${price}` : ''}.</p>
        <ul>
          {SHOPS.map((shop) => (
            <li key={shop.id}>
              <h2>{shop.name}</h2>
              <p>{shop.street}</p>
              <p className="tajuk"><Status shop={shop} /></p>
              <a className="tombol t-kuning nomor" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))}><Chat /><span className="sr-only">WhatsApp</span><Roll>{shop.phone}</Roll></a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
