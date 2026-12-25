import { useId, useRef, useState } from 'react'
import { file } from '../lib/file.ts'
import { MAX_KILO, MIN_KILO, STEP_KILO, formatKilo, overMax, parseKilo, toKilo } from '../lib/kilo.ts'
import { termsAt } from '../lib/price.ts'
import { useOrder } from '../state/order.ts'
import { Minus, Plus } from './icons.tsx'
import { Live } from './Live.tsx'

const STEPS = (MAX_KILO - MIN_KILO) / STEP_KILO
const NUMBERS = [1, 5, 10, 15, 20, 25, 30]
/** One mark for every half kilo, how high each stands. Highest at 1, 5, 10 and so on. */
const MARKS = Array.from({ length: STEPS + 1 }, (_, i) => MIN_KILO + i * STEP_KILO).map((kilo) => (NUMBERS.includes(kilo) ? '100%' : kilo % 1 ? '46%' : '71%'))
/** Text field, buttons and a ruler. The knob on the 3D machine sets the same number. */
export function KiloControl({ children }: { children?: React.ReactNode }) {
  const { kilo, setKilo, chosen, service, shop } = useOrder()
  const [draft, setDraft] = useState<string | null>(null)
  const [asked, setAsked] = useState<number | null>(null)
  const before = useRef({ kilo, chosen })
  const id = useId()
  const min = (service && termsAt(service, shop).minKilo) || MIN_KILO
  const shown = draft ?? formatKilo(kilo), at = (kilo - MIN_KILO) / STEP_KILO

  const choose = (n: number, chosen = true) => {
    setAsked(n)
    setKilo(toKilo(n, min), chosen)
  }
  /** Every key counts at once, so that button, machine and field never show two weights. */
  const type = (text: string) => {
    setDraft(text)
    const typed = parseKilo(text)
    if (typed !== null) choose(typed)
  }
  return (
    <>
      <label htmlFor={id} className="kilo">
        <span className="sr-only">Berat cucian dalam kilo</span>
        <span className="angka" data-isi={shown || '0'}>
          <input id={id} inputMode="decimal" autoComplete="off" maxLength={5} value={shown}
            onFocus={(e) => e.target.select()} onChange={(e) => type(e.target.value)} onBlur={() => setDraft(null)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </span>
        <span className="tajuk" aria-hidden="true">kg</span>
      </label>
      {children}
      <div className="putaran">
        <button type="button" className="tombol t-garis bulat" data-nada="kurang" aria-label="Kurangi setengah kilo" aria-disabled={kilo <= min} onClick={() => choose(kilo - STEP_KILO)}><Minus /></button>
        <div className="mistar" style={{ '--isi-mistar': at / STEPS }}>
          <div className="skala" aria-hidden="true">{MARKS.map((height, i) => <i key={i} className={i > at ? undefined : 'terisi'} style={{ '--di': i / STEPS, height }} />)}</div>
          <div aria-hidden="true">{NUMBERS.map((n) => <span key={n} style={{ '--di': (n - MIN_KILO) / (MAX_KILO - MIN_KILO) }}>{n}</span>)}</div>
          <input type="range" aria-label="Geser berat cucian" min={MIN_KILO} max={MAX_KILO} step={STEP_KILO} value={kilo}
            aria-valuetext={`${formatKilo(kilo)} kilo`} onChange={(e) => choose(Number(e.target.value))}
            // A thumb that scrolls the page may start on the ruler. The browser then takes it away, and the weight goes back.
            onPointerDown={() => (before.current = { kilo, chosen })} onPointerCancel={() => choose(before.current.kilo, before.current.chosen)} />
          <img src={file('tanda/geser.webp')} alt="" width="48" height="48" />
        </div>
        <button type="button" className="tombol t-garis bulat" data-nada="tambah" aria-label="Tambah setengah kilo" aria-disabled={kilo >= MAX_KILO} onClick={() => choose(Math.min(MAX_KILO, kilo + STEP_KILO))}><Plus /></button>
      </div>
      <p className="kecil catatan" role="status">
        <Live>{overMax(asked, kilo) ? 'Paling banyak 30 kg. Lebih dari itu, tulis di pesan.' : `${min > MIN_KILO ? `Mulai dari ${formatKilo(min)} kg.` : 'Perkiraan.'} Berat dan harga pasti dihitung di toko.`}</Live>
      </p>
    </>
  )
}
