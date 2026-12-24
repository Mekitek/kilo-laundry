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
import { Still } from '../ui/Still.tsx'

export function Counter({ mode }: { mode: Mode }) {
  const order = useOrder()
  const { kilo, service, setService, shop: shopId, setShop, suggested, now } = order
  const shop = SHOPS.find((s) => s.id === shopId)!
  const price = service && estimate(service, kilo, shopId)
  return (
    <section id="harga" className="adegan" style={{ '--panjang': 2 }} aria-labelledby="harga-judul">
      <div className="panggung flex flex-col justify-end min-[1000px]:justify-center">
        {mode === 'light' && <Still name="harga" />}
        <div className="kain w-full self-end max-[999px]:min-[600px]:mx-auto max-[999px]:min-[600px]:w-[520px] max-[999px]:min-[600px]:self-center px-6 pt-6 pb-5 min-[1000px]:w-[440px] max-[999px]:px-5 max-[999px]:pt-5 max-[999px]:pb-4 [[data-mode=light]_&]:max-[999px]:mt-[46svh]">
          <h2 id="harga-judul" tabIndex={-1} className="text-[clamp(26px,3.1vw,44px)]!">Putar, lihat kilonya.</h2>
          {SERVICES.length > 1 && (
            <label className="mt-3 block">
              <span className="font-bold">Layanan</span>
              <select className="mt-1 h-12 w-full rounded-[5px] bg-white px-3 font-bold shadow-[inset_0_0_0_1.5px_#a9c9d6]" value={service?.id} onChange={(e) => setService(e.target.value)}>
                {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          )}
          <div className="mt-2 min-[1000px]:mt-4"><KiloControl /></div>
          <div className="mt-1 leading-snug" aria-live="polite">
            {price ? (
              <p className="font-[Getai] text-[34px] leading-none"><CountUp value={price.total} format={formatRupiah} /></p>
            ) : (
              <p className="text-[17px] font-bold">Harga dikonfirmasi lewat WhatsApp</p>
            )}
            {price && price.billed !== kilo && <p className="text-sm font-bold">Dihitung {formatKilo(price.billed)} kg.</p>}
            <p className="text-[14.5px]">Perkiraan. Berat dan harga pasti dihitung di toko.</p>
          </div>
          <fieldset className="mt-3 grid grid-cols-2 gap-2">
            <legend className="sr-only">Pilih cabang</legend>
            {SHOPS.map((s) => (
              <label key={s.id} className="pilih">
                <input type="radio" name="cabang" checked={s.id === shopId} onChange={() => setShop(s.id)} />
                <strong className="block">{s.name}</strong>
                <span className="text-sm">{shopStatus(s, now).open ? 'Buka' : 'Tutup'}{s.id === suggested && ', disarankan'}</span>
              </label>
            ))}
          </fieldset>
          <a className="tombol tombol-utama mt-3 w-full max-[999px]:px-2! max-[999px]:text-[17px]!" target="_blank" rel="noopener" href={waLink(shop, orderMessage({ shop, kilo, service }))}>
            <Chat /> Pesan {formatKilo(kilo)} kg lewat WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}
