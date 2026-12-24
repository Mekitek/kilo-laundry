import { useState } from 'react'
import { FACTS_DATE, SHOPS } from '../data/shops.ts'
import { distanceKm, formatKm } from '../lib/distance.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder, type LocateState } from '../state/order.ts'
import { SKY } from '../trip/drift.ts'
import { useTrip } from '../trip/trip.ts'
import { Chat } from '../ui/icons.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Status } from '../ui/Status.tsx'
import { Still } from '../ui/Still.tsx'

const SAYS: Record<Exclude<LocateState, 'ok'>, string> = {
  idle: 'Lokasi dihitung di ponsel kamu dan tidak dikirim ke mana pun.',
  busy: 'Mencari lokasi kamu...',
  rough: 'Lokasi kamu kurang tepat untuk dibandingkan. Lihat kedua cabang di bawah ini.',
  denied: 'Lokasi tidak diizinkan. Tidak apa-apa, lihat kedua cabang di bawah ini.',
  failed: 'Lokasi belum ketemu. Lihat kedua cabang di bawah ini.',
}
const SOURCE = `Sumber: Google Maps, ${FACTS_DATE}. Jam bisa berbeda di hari libur.`

export function Shops({ mode }: { mode: Mode }) {
  const { here, locate, locateState, suggested, kilo, service } = useOrder()
  const nearest = SHOPS.find((s) => s.id === suggested)!
  // Dark words need the bright sky: they wait until the camera has come up out of the water.
  const [sky, setSky] = useState(false)
  useTrip((p) => setSky(p > SKY))
  return (
    <section id="cabang" className="adegan" style={{ '--panjang': 2 }} aria-labelledby="cabang-judul">
      <div className="panggung dua-cabang">
        {mode === 'light' && <Still name="cabang" />}
        <div className="kepala" data-tunggu={mode === '3d' && !sky ? '' : undefined}>
          <h2 id="cabang-judul" tabIndex={-1}>Dua cabang<br />di Denpasar.</h2>
          <div className="terdekat">
            <button type="button" className="tombol t-tinta" onClick={locate} aria-disabled={locateState === 'busy'}><span>Cari yang terdekat</span></button>
            <p role="status">{locateState === 'ok' && here ? `Terdekat: ${nearest.name}, ${formatKm(distanceKm(here, nearest))} garis lurus dari kamu.` : SAYS[locateState === 'ok' ? 'idle' : locateState]}</p>
            <p className="hanya-meja">{SOURCE}</p>
          </div>
        </div>
        {SHOPS.map((shop, i) => (
          <div key={shop.id} className="toko">
            <Sheet as="article" mode={mode} side={i ? 'kanan' : 'kiri'} aria-labelledby={`${shop.id}-nama`}>
              <h3 id={`${shop.id}-nama`}>{shop.name}</h3>
              <p className="tajuk"><Status shop={shop} /></p>
              <address>
                {shop.street}<br />{shop.area}
                {shop.hoursText.map((line) => <span key={line}>{line} WITA</span>)}
                {here && <strong>{formatKm(distanceKm(here, shop))} dari kamu{shop.id === suggested && ', terdekat'}</strong>}
              </address>
              <div className="pasangan">
                <a className="tombol t-kuning nomor" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))}><Chat /><span className="sr-only">WhatsApp</span><span>{shop.phone}</span></a>
                <a className="tombol t-garis" target="_blank" rel="noopener" href={shop.maps}><span>Buka di <br />Google Maps</span></a>
              </div>
              {i > 0 && <p className="kecil hanya-hp">{SOURCE}</p>}
            </Sheet>
          </div>
        ))}
      </div>
    </section>
  )
}
