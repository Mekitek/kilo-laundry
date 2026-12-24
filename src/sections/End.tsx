import { useRef } from 'react'
import { FACTS_DATE, INSTAGRAM, SHOPS } from '../data/shops.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder } from '../state/order.ts'
import { stampAt } from '../trip/drift.ts'
import { useTrip } from '../trip/trip.ts'
import { Chat } from '../ui/icons.tsx'
import { Still } from '../ui/Still.tsx'

export function End({ mode, children }: { mode: Mode; children: React.ReactNode }) {
  const { setPicking } = useOrder()
  const stamp = useRef<HTMLSpanElement>(null)
  useTrip((p) => {
    if (mode !== '3d' || !stamp.current) return
    const { scale, opacity } = stampAt(p - 6)
    stamp.current.style.transform = `scale(${scale})`
    stamp.current.style.opacity = String(opacity)
  })
  return (
    <section id="selesai" className="adegan" style={{ '--panjang': 2.1 }} aria-labelledby="selesai-judul">
      <div className="panggung flex flex-col">
        {mode === 'light' && <Still name="selesai" />}
        <p className="cap-tempat"><span ref={stamp} key={mode} className="cap">Bersih</span></p>
        <div className="kain mt-auto w-full max-[999px]:min-[600px]:mx-auto max-[999px]:min-[600px]:w-[520px] px-6 pt-6 pb-5 min-[1000px]:w-[470px]">
          <h2 id="selesai-judul" tabIndex={-1} className="text-[clamp(34px,3.6vw,50px)]!">Giliran cucianmu.</h2>
          <ul className="mt-3 list-none p-0">
            {SHOPS.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3">
                <span className="whitespace-nowrap"><strong>{s.name}</strong> {s.rating} dari 5</span>
                <a className="tautan whitespace-nowrap" target="_blank" rel="noopener" href={s.maps}>{s.reviews} ulasan</a>
              </li>
            ))}
          </ul>
          <p className="text-sm">Rating Google, {FACTS_DATE}.</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5">
            <button type="button" className="tombol tombol-utama max-[999px]:px-4! max-[999px]:text-[17px]! max-[999px]:whitespace-nowrap" onClick={() => setPicking(true)}><Chat /> Pesan lewat WhatsApp</button>
            <a className="tautan" target="_blank" rel="noopener" href={INSTAGRAM}>Instagram</a>
          </div>
        </div>
        {children}
      </div>
    </section>
  )
}
