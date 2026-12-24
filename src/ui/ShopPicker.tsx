import { useEffect, useRef } from 'react'
import { SHOPS } from '../data/shops.ts'
import { distanceKm, formatKm } from '../lib/distance.ts'
import { isOutside } from '../lib/outside.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import { useOrder } from '../state/order.ts'
import { Chat } from './icons.tsx'
import { Status } from './Status.tsx'

/** Opened by the general WhatsApp buttons, so that people see which shop they write to. */
export function ShopPicker() {
  const { picking, setPicking, suggested, kilo, service, here } = useOrder()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (picking) ref.current?.showModal()
    else ref.current?.close()
  }, [picking])

  return (
    <dialog ref={ref} className="pemilih" aria-labelledby="pemilih-judul" onClose={() => setPicking(false)}
      onClick={(e) => isOutside(e.currentTarget.getBoundingClientRect(), { clientX: e.clientX, clientY: e.clientY, detail: e.detail }) && setPicking(false)}>
      <h2 id="pemilih-judul">Pilih cabang</h2>
      <p>Pesannya sudah tertulis di WhatsApp. Kamu yang tekan kirim.</p>
      <ul>
        {[...SHOPS].sort((a, b) => Number(b.id === suggested) - Number(a.id === suggested)).map((shop) => (
          <li key={shop.id}>
            <h3>{shop.name}</h3>
            <p>{shop.street}{here && `, ${formatKm(distanceKm(here, shop))} dari kamu`}</p>
            <p className="tajuk"><Status shop={shop} /></p>
            <a className="tombol t-kuning nomor" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))} onClick={() => setPicking(false)}>
              <Chat /><span className="sr-only">WhatsApp</span><span>{shop.phone}</span>
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="tombol t-garis" onClick={() => setPicking(false)}><span>Batal</span></button>
    </dialog>
  )
}
