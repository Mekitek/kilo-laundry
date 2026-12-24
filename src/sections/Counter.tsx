import { SERVICES } from '../data/services.ts'
import { SHOPS } from '../data/shops.ts'
import { shopStatus } from '../lib/hours.ts'
import { formatKilo } from '../lib/kilo.ts'
import { estimate, formatRupiah } from '../lib/price.ts'
import { orderMessage, waLink } from '../lib/whatsapp.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder } from '../state/order.ts'
import { CountUp } from '../ui/CountUp.tsx'
import { Chat } from '../ui/icons.tsx'
import { KiloControl } from '../ui/KiloControl.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Still } from '../ui/Still.tsx'

export function Counter({ mode }: { mode: Mode }) {
  const { kilo, service, setService, shop: shopId, setShop, suggested, now } = useOrder()
  const shop = SHOPS.find((s) => s.id === shopId)!
  const price = service && estimate(service, kilo, shopId)
  return (
    <section id="harga" className="adegan" style={{ '--panjang': 2.3 }} aria-labelledby="harga-judul">
      <div className="panggung">
        {mode === 'light' && <Still name="harga" />}
        <Sheet mode={mode} side="kanan" className="penghitung">
          <h2 id="harga-judul" tabIndex={-1} className="tajuk">{mode === '3d' ? 'Putar' : 'Geser'}, lihat kilonya.</h2>
          {SERVICES.length > 1 && (
            <label className="layanan">
              <span className="sr-only">Layanan</span>
              <select value={service?.id} onChange={(e) => setService(e.target.value)}>
                {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          )}
          <KiloControl>
            <div className="harga" aria-live="polite">
              {price ? (
                <>
                  <p className="tajuk"><CountUp value={price.total} format={formatRupiah} /></p>
                  {price.billed !== kilo && <p className="kecil">Dihitung {formatKilo(price.billed)} kg</p>}
                </>
              ) : <p className="belum">Harga dikonfirmasi lewat WhatsApp</p>}
            </div>
          </KiloControl>
          <fieldset className="cabang-pilih">
            <legend className="sr-only">Pilih cabang</legend>
            {SHOPS.map((s) => (
              <label key={s.id}>
                <input type="radio" name="cabang" checked={s.id === shopId} onChange={() => setShop(s.id)} />
                <span className="tajuk">{s.name}</span>
                <small>{shopStatus(s, now).open ? 'Buka' : 'Tutup'}{s.id === suggested && ', disarankan'}</small>
              </label>
            ))}
          </fieldset>
          <a className="tombol t-kuning" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))}>
            <Chat /><span>Pesan {formatKilo(kilo)} kg lewat WhatsApp</span>
          </a>
        </Sheet>
      </div>
    </section>
  )
}
