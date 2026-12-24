import { useEffect, useRef } from 'react'
import { SHOPS } from '../data/shops.ts'
import { distanceKm, formatKm } from '../lib/distance.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import { useOrder } from '../state/order.ts'
import { Chat } from './icons.tsx'
import { Status } from './Status.tsx'

/** Opened by the general WhatsApp buttons. Nobody writes to a shop they did not choose here. */
export function ShopPicker() {
  const { picking, setPicking, suggested, kilo, service, here } = useOrder()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (picking) ref.current?.showModal()
    else ref.current?.close()
  }, [picking])

  return (
    <dialog ref={ref} className="kain pemilih" aria-labelledby="pemilih-judul" onClose={() => setPicking(false)}
      onClick={(e) => e.target === e.currentTarget && setPicking(false)}>
      <h2 id="pemilih-judul" className="text-[34px]!">Pilih cabang</h2>
      <p className="mt-2">Pesannya sudah tertulis di WhatsApp. Kamu yang tekan kirim.</p>
      <ul className="mt-5 grid gap-3">
        {[...SHOPS].sort((a, b) => Number(b.id === suggested) - Number(a.id === suggested)).map((shop) => (
          <li key={shop.id} className="rounded-[5px] bg-white p-4">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <strong className="text-xl">{shop.name}</strong>
              {shop.id === suggested && <span className="rounded-[3px] bg-(--kuning) px-2 text-sm font-bold">Disarankan</span>}
            </p>
            <p className="leading-snug">{shop.street}{here && `, ${formatKm(distanceKm(here, shop))} dari kamu`}</p>
            <p className="mt-1"><Status shop={shop} /></p>
            <a className="tombol tombol-utama tombol-kecil mt-3 w-full" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))} onClick={() => setPicking(false)}>
              <Chat /> <span className="whitespace-nowrap">{shop.phone}</span><span className="sr-only">lewat WhatsApp</span>
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="tautan mt-3" onClick={() => setPicking(false)}>Batal</button>
    </dialog>
  )
}
