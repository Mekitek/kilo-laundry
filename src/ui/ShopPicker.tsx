import { SHOPS } from '../data/shops.ts'
import { distanceKm, formatKm } from '../lib/distance.ts'
import { generalMessage, waLink } from '../lib/whatsapp.ts'
import { useOrder } from '../state/order.ts'
import { Dialog } from './Dialog.tsx'
import { Chat } from './icons.tsx'
import { Live } from './Live.tsx'
import { Status } from './Status.tsx'
import { Roll } from './Roll.tsx'

/** Opened by the general WhatsApp buttons, so that people see which shop they write to. */
export function ShopPicker() {
  const { picking, setPicking, suggested, kilo, service, chosen, here } = useOrder()
  return (
    <Dialog open={picking} onClose={() => setPicking(false)} name="pemilih" title="Pilih cabang">
      <p>Pesannya sudah tertulis di WhatsApp. Kamu yang tekan kirim.</p>
      <ul>
        {[...SHOPS].sort((a, b) => Number(b.id === suggested) - Number(a.id === suggested)).map((shop) => (
          <li key={shop.id}>
            <h3>{shop.name}</h3>
            <p><Live>{here ? `${shop.street}, ${formatKm(distanceKm(here, shop))} dari kamu` : shop.street}</Live></p>
            <p className="tajuk"><Status shop={shop} /></p>
            <a className="tombol t-kuning nomor" target="_blank" rel="noopener" href={waLink(shop, generalMessage({ shop, kilo, service, chosen }))} onClick={() => setPicking(false)}>
              <Chat /><span className="sr-only">WhatsApp</span><Roll>{shop.phone}</Roll>
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="tombol t-garis" data-bunyi="tutup" onClick={() => setPicking(false)}><Roll>Batal</Roll></button>
    </Dialog>
  )
}
