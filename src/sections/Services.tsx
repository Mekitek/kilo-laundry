import { howTo } from '../data/howto.ts'
import { file } from '../lib/file.ts'
import type { Mode } from '../state/decideMode.ts'
import { SPOTS, stand, stepSpot } from '../trip/spots.ts'
import { SIGNS } from '../ui/icons.tsx'
import { Still } from '../ui/Still.tsx'

/** Under water. The steps take turns on one piece of glass, while the laundry floats past behind it. */
export function Services({ mode }: { mode: Mode }) {
  const steps = howTo(mode)
  return (
    <section id="layanan" className="adegan" style={{ '--panjang': 1.2 + steps.length * 0.75 }} aria-labelledby="layanan-judul">
      <div className="panggung bawah-laut">
        {mode === 'light' && <Still name="layanan" />}
        <h2 id="layanan-judul" tabIndex={-1} data-air="" {...stand(SPOTS.layanan)}>Cara pesan</h2>
        <ol className="langkah-pesan">
          {steps.map(({ title, text, sign }, i) => (
            <li key={title} className="rambu kaca" {...stand(stepSpot(i, steps.length))}>
              <img src={file(`tanda/${SIGNS[sign]}.webp`)} alt="" width="240" height="240" />
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="urutan" aria-hidden="true">{steps.map((s, k) => <i key={s.title} className={k === i ? 'ini' : undefined} />)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
