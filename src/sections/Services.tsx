import { useRef, type ReactNode } from 'react'
import { SERVICES } from '../data/services.ts'
import { formatRupiah } from '../lib/price.ts'
import type { Mode } from '../state/decideMode.ts'
import { useTrip } from '../trip/trip.ts'
import { drift } from '../trip/drift.ts'
import { BagSign, ChatSign, KnobSign } from '../ui/icons.tsx'
import { Still } from '../ui/Still.tsx'

type Label = { title: string; text: string; sign?: ReactNode }
const HOW_TO: Label[] = [
  { title: 'Pilih kilo', text: 'Putar kenop mesin sampai beratnya kira-kira pas. Tidak perlu tepat.', sign: <KnobSign /> },
  { title: 'Kirim WhatsApp', text: 'Pesannya sudah tertulis. Pilih cabang, lalu tekan kirim.', sign: <ChatSign /> },
  { title: 'Bawa ke cabang', text: 'Antar cucian di jam buka. Berat pastinya ditimbang di toko.', sign: <BagSign /> },
]
const labels: Label[] = SERVICES.length
  ? SERVICES.map((s) => ({ title: s.name, text: `${formatRupiah(s.pricePerKilo)} per kilo${s.finish ? `, selesai ${s.finish}` : ''}` }))
  : HOW_TO

export function Services({ mode }: { mode: Mode }) {
  const list = useRef<HTMLUListElement>(null)
  useTrip((p) => {
    if (mode !== '3d' || !list.current) return
    ;[...list.current.children].forEach((item, i) => {
      const d = drift(p - 4, i, labels.length)
      const style = (item as HTMLElement).style
      style.opacity = String(d.opacity)
      style.visibility = d.opacity > 0.01 ? 'visible' : 'hidden'
      style.transform = `translate(-50%, -50%) translate(${d.x * 34}vw, ${d.y * 58}svh) rotate(${d.turn * 13}deg)`
    })
  })
  return (
    <section id="layanan" className="adegan gelap" style={{ '--panjang': 1.2 + labels.length * 0.75 }} aria-labelledby="layanan-judul">
      <div className="panggung">
        {mode === 'light' && <Still name="layanan" />}
        <h2 id="layanan-judul" tabIndex={-1}>{SERVICES.length ? 'Layanan' : 'Cara pesan'}</h2>
        <ul ref={list} className="hanyut list-none p-0" key={mode}>
          {labels.map((label) => (
            <li key={label.title} className="kain label-cuci">
              {label.sign}
              <h3 className="mt-3 text-[34px]">{label.title}</h3>
              <p className="mt-2 text-lg leading-snug">{label.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
