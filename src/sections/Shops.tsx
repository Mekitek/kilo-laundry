import { FACTS_DATE, SHOPS } from '../data/shops.ts'
import { distanceKm, formatKm } from '../lib/distance.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder, type LocateState } from '../state/order.ts'
import { Chat } from '../ui/icons.tsx'
import { Status } from '../ui/Status.tsx'
import { Still } from '../ui/Still.tsx'

const SAYS: Record<LocateState, string> = {
  idle: 'Lokasi dihitung di ponsel kamu dan tidak dikirim ke mana pun.',
  busy: 'Mencari lokasi kamu...',
  ok: 'Jarak garis lurus dari tempat kamu sekarang.',
  rough: 'Lokasi kamu kurang tepat untuk dibandingkan. Kedua cabang ada di bawah ini.',
  denied: 'Lokasi tidak diizinkan. Tidak apa-apa, kedua cabang ada di bawah ini.',
  failed: 'Lokasi belum ketemu. Kedua cabang ada di bawah ini.',
}

export function Shops({ mode }: { mode: Mode }) {
  const { here, locate, locateState, suggested, kilo, service } = useOrder()
  return (
    <section id="cabang" className="adegan bebas" style={{ '--panjang': 2 }} aria-labelledby="cabang-judul">
      <div className="panggung flex flex-col">
        {mode === 'light' && <Still name="cabang" />}
        <div className="max-w-[620px]">
          <h2 id="cabang-judul" tabIndex={-1}>Dua cabang di Denpasar.</h2>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className="tombol tombol-tinta tombol-kecil" onClick={locate} disabled={locateState === 'busy'}>Cari yang terdekat</button>
            <p role="status" className="max-w-[23em] leading-snug">{SAYS[locateState]}</p>
          </div>
        </div>
        <div className="mt-auto grid items-end gap-x-6 min-[1000px]:grid-cols-2 min-[1180px]:grid-cols-[430px_430px] min-[1180px]:justify-between">
          {SHOPS.map((shop) => (
            <article key={shop.id} aria-labelledby={`${shop.id}-nama`} className="kain w-full max-[999px]:mx-auto max-[999px]:max-w-[560px] px-6 pt-6 pb-5 max-[999px]:mt-[46svh] [[data-mode=light]_&]:max-[999px]:mt-6 [[data-mode=light]_&]:min-[1000px]:mt-[42svh]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 id={`${shop.id}-nama`} className="text-[clamp(28px,8.2vw,34px)]">{shop.name}</h3>
                {here && <p className="font-bold">{formatKm(distanceKm(here, shop))}{shop.id === suggested && ', terdekat'}</p>}
              </div>
              <p className="mt-1"><Status shop={shop} /></p>
              <address className="mt-2 leading-snug not-italic">{shop.street}<br />{shop.area}</address>
              <p className="mt-2 leading-snug">{shop.hoursText.map((line) => <span key={line} className="block">{line} WITA</span>)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                <a className="tombol tombol-utama tombol-kecil" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))}><Chat /> {shop.phone}</a>
                <a className="tautan" target="_blank" rel="noopener" href={shop.maps}>Buka di Google Maps</a>
              </div>
            </article>
          ))}
        </div>
        <p className="kain mt-3 self-start max-[999px]:min-[600px]:mx-auto px-4 py-3 text-sm">Sumber: Google Maps, {FACTS_DATE}. Jam bisa berbeda di hari libur.</p>
      </div>
    </section>
  )
}
