import { useRef } from 'react'
import { howTo } from '../data/howto.ts'
import { SERVICES } from '../data/services.ts'
import { SHOPS } from '../data/shops.ts'
import { priceText } from '../lib/price.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder } from '../state/order.ts'
import { drift, underAir } from '../trip/drift.ts'
import { useTrip } from '../trip/trip.ts'
import { SIGNS } from '../ui/icons.tsx'
import { Still } from '../ui/Still.tsx'

export function Services({ mode }: { mode: Mode }) {
  const panel = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null)
  const order = useOrder(), shop = SHOPS.find((s) => s.id === order.shop)!
  const signs: { title: string; text: string; sign?: keyof typeof SIGNS }[] = SERVICES.length ? SERVICES.map((s) => ({ title: s.name, text: priceText(s, shop) })) : howTo(mode)
  useTrip((p) => {
    if (mode !== '3d' || !list.current || !panel.current) return
    panel.current.style.opacity = String(underAir(p - 4))
    const narrow = innerWidth < 1000
    ;[...list.current.children].forEach((item, i) => {
      const d = drift(p - 4, i, signs.length)
      const style = (item as HTMLElement).style
      style.opacity = String(d.opacity)
      style.transform = `translate3d(${(d.x * (narrow ? 108 : 36)).toFixed(2)}vw, ${(d.y * (narrow ? 10 : 50)).toFixed(2)}svh, 0) rotate(${(d.turn * 7).toFixed(2)}deg)`
    })
  })
  return (
    <section id="layanan" className="adegan" style={{ '--panjang': 1.2 + signs.length * 0.75 }} aria-labelledby="layanan-judul">
      <div ref={panel} key={mode} className="panggung bawah-laut">
        {mode === 'light' && <Still name="layanan" />}
        <h2 id="layanan-judul" tabIndex={-1}>{SERVICES.length ? 'Layanan' : 'Cara pesan'}</h2>
        <ul ref={list} className="hanyut">
          {signs.map(({ title, text, sign }) => (
            <li key={title} className="rambu">
              {sign && <img src={`${import.meta.env.BASE_URL}tanda/${SIGNS[sign]}.webp`} alt="" width="240" height="240" />}
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
