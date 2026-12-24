import { FACTS_DATE, SHOPS } from '../data/shops.ts'
import { distanceKm, formatKm } from '../lib/distance.ts'
import { file } from '../lib/file.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder, type LocateState } from '../state/order.ts'
import { SPOTS, stand } from '../trip/spots.ts'
import { Chat } from '../ui/icons.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Status } from '../ui/Status.tsx'
import { Still } from '../ui/Still.tsx'
import { Roll } from '../ui/Roll.tsx'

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
  return (
    <section id="cabang" className="adegan" style={{ '--panjang': 2 }} aria-labelledby="cabang-judul">
      <div className="panggung dua-cabang">
        {mode === 'light' && <Still name="cabang" />}
        <div className="kepala" {...stand(SPOTS.cabang, SPOTS.toko[0])}>
          <h2 id="cabang-judul" tabIndex={-1} data-air="">Dua cabang<br />di Denpasar.</h2>
          <div className="terdekat">
            <button type="button" className="tombol t-garis t-lepas" onClick={locate} aria-disabled={locateState === 'busy'}><Roll>Cari yang terdekat</Roll></button>
            <p role="status">{locateState === 'ok' && here ? `Terdekat: ${nearest.name}, ${formatKm(distanceKm(here, nearest))} garis lurus dari kamu.` : SAYS[locateState === 'ok' ? 'idle' : locateState]}</p>
            <p className="hanya-meja">{SOURCE}</p>
          </div>
        </div>
        {SHOPS.map((shop, i) => (
          <div key={shop.id} className="toko">
            <Sheet as="article" className="kaca" side={i ? 'kanan' : 'kiri'} {...stand(SPOTS.cabang, SPOTS.toko[i])} aria-labelledby={`${shop.id}-nama`}>
              {['kiri', 'kanan'].map((side) => <img key={side} className={`jepit jepit-${side}`} src={file('tanda/jepit.webp')} alt="" width="56" height="56" />)}
              <h3 id={`${shop.id}-nama`}>{shop.name}</h3>
              <p className="tajuk"><Status shop={shop} /></p>
              <address>
                {shop.street}<br />{shop.area}
                {shop.hoursText.map((line) => <span key={line}>{line} WITA</span>)}
                {here && <strong>{formatKm(distanceKm(here, shop))} dari kamu{shop.id === suggested && ', terdekat'}</strong>}
              </address>
              <div className="pasangan">
                <a className="tombol t-kuning nomor" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))}><Chat /><span className="sr-only">WhatsApp</span><Roll>{shop.phone}</Roll></a>
                <a className="tombol t-garis" target="_blank" rel="noopener" href={shop.maps}><Roll><i>Buka di </i>Google Maps</Roll></a>
              </div>
              {i > 0 && <p className="kecil hanya-hp">{SOURCE}</p>}
            </Sheet>
          </div>
        ))}
      </div>
    </section>
  )
}
