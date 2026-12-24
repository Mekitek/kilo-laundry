import { useId, useState } from 'react'
import { MAX_KILO, MIN_KILO, STEP_KILO, formatKilo, parseKilo, toKilo } from '../lib/kilo.ts'
import { termsAt } from '../lib/price.ts'
import { useOrder } from '../state/order.ts'
import { Minus, Plus } from './icons.tsx'

/** Slider, buttons and text field. The knob on the 3D machine sets the same number. */
export function KiloControl() {
  const { kilo, setKilo, service, shop } = useOrder()
  const [draft, setDraft] = useState<string | null>(null)
  const [tooMuch, setTooMuch] = useState(false)
  const id = useId()
  const min = (service && termsAt(service, shop).minKilo) || MIN_KILO

  const choose = (n: number) => {
    setTooMuch(n > MAX_KILO)
    setKilo(toKilo(n, min))
  }
  const commit = () => {
    const typed = draft === null ? null : parseKilo(draft)
    if (typed !== null) choose(typed)
    setDraft(null)
  }
  return (
    <div>
      <div className="flex items-center gap-3">
        <button type="button" className="bulat" aria-label="Kurangi setengah kilo" disabled={kilo <= min} onClick={() => choose(kilo - STEP_KILO)}><Minus /></button>
        <label htmlFor={id} className="flex min-w-0 flex-1 items-baseline justify-center gap-2">
          <span className="sr-only">Berat cucian dalam kilo</span>
          <span className="text-[46px] leading-none">
            <input id={id} className="isian" style={{ width: `${Math.max(1, (draft ?? formatKilo(kilo)).length) * 0.68 + 0.2}em` }} inputMode="decimal" autoComplete="off" maxLength={8} value={draft ?? formatKilo(kilo)}
              onFocus={(e) => e.target.select()} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </span>
          <span className="text-2xl font-bold">kg</span>
        </label>
        <button type="button" className="bulat" aria-label="Tambah setengah kilo" disabled={kilo >= MAX_KILO} onClick={() => choose(kilo + STEP_KILO)}><Plus /></button>
      </div>
      <input type="range" className="geser" aria-label="Geser berat cucian" min={min} max={MAX_KILO} step={STEP_KILO} value={kilo}
        aria-valuetext={`${formatKilo(kilo)} kilo`} style={{ '--isi': `${((kilo - min) / (MAX_KILO - min)) * 100}%` }} onChange={(e) => choose(Number(e.target.value))} />
      <p role="status" className="text-sm font-bold empty:hidden">{tooMuch ? 'Di sini paling banyak 30 kg. Lebih dari itu, tulis di pesan WhatsApp.' : ''}</p>
      {min > MIN_KILO && <p className="text-sm">Mulai dari {formatKilo(min)} kg.</p>}
    </div>
  )
}
