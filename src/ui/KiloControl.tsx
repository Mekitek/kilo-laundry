import { useId, useState } from 'react'
import { MAX_KILO, MIN_KILO, STEP_KILO, formatKilo, overMax, parseKilo, toKilo } from '../lib/kilo.ts'
import { termsAt } from '../lib/price.ts'
import { useOrder } from '../state/order.ts'
import { Minus, Plus } from './icons.tsx'

const STEPS = (MAX_KILO - MIN_KILO) / STEP_KILO
const NUMBERS = [1, 5, 10, 15, 20, 25, 30]
/** Marks of the ruler from step a to step b, one for every half kilo. Longer at 1, 5, 10 and so on. */
const marks = (a: number, b: number) => {
  let line = ''
  for (let i = a; i <= b; i++) {
    const kilo = MIN_KILO + i * STEP_KILO, long = NUMBERS.includes(kilo) ? 24 : kilo % 1 ? 11 : 17
    line += `M${i} ${12 - long / 2}v${long}`
  }
  return line
}

/** Text field, buttons and a ruler. The knob on the 3D machine sets the same number. */
export function KiloControl({ children }: { children?: React.ReactNode }) {
  const { kilo, setKilo, service, shop } = useOrder()
  const [draft, setDraft] = useState<string | null>(null)
  const [asked, setAsked] = useState<number | null>(null)
  const id = useId()
  const min = (service && termsAt(service, shop).minKilo) || MIN_KILO
  const shown = draft ?? formatKilo(kilo), at = (kilo - MIN_KILO) / STEP_KILO

  const choose = (n: number) => {
    setAsked(n)
    setKilo(toKilo(n, min))
  }
  const commit = () => {
    const typed = draft === null ? null : parseKilo(draft)
    if (typed !== null) choose(typed)
    setDraft(null)
  }
  return (
    <>
      <label htmlFor={id} className="kilo">
        <span className="sr-only">Berat cucian dalam kilo</span>
        <span className="angka" data-isi={shown || '0'}>
          <input id={id} inputMode="decimal" autoComplete="off" maxLength={8} value={shown}
            onFocus={(e) => e.target.select()} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </span>
        <span className="tajuk" aria-hidden="true">kg</span>
      </label>
      {children}
      <div className="putaran">
        <button type="button" className="tombol t-garis bulat" aria-label="Kurangi setengah kilo" disabled={kilo <= min} onClick={() => choose(kilo - STEP_KILO)}><Minus /></button>
        <div className="mistar" style={{ '--isi': at / STEPS }}>
          <svg viewBox={`0 0 ${STEPS} 24`} preserveAspectRatio="none" aria-hidden="true"><path d={marks(at + 1, STEPS)} opacity=".5" /><path className="terisi" d={marks(0, at)} /></svg>
          <div aria-hidden="true">{NUMBERS.map((n) => <span key={n} style={{ '--di': (n - MIN_KILO) / (MAX_KILO - MIN_KILO) }}>{n}</span>)}</div>
          <input type="range" aria-label="Geser berat cucian" min={MIN_KILO} max={MAX_KILO} step={STEP_KILO} value={kilo}
            aria-valuetext={`${formatKilo(kilo)} kilo`} onChange={(e) => choose(Number(e.target.value))} />
          <b aria-hidden="true" />
        </div>
        <button type="button" className="tombol t-garis bulat" aria-label="Tambah setengah kilo" disabled={kilo >= MAX_KILO} onClick={() => choose(kilo + STEP_KILO)}><Plus /></button>
      </div>
      <p className="kecil catatan" role="status">
        {overMax(asked, kilo) ? 'Paling banyak 30 kg. Lebih dari itu, tulis di pesan.' : `${min > MIN_KILO ? `Mulai dari ${formatKilo(min)} kg.` : 'Perkiraan.'} Berat dan harga pasti dihitung di toko.`}
      </p>
    </>
  )
}
