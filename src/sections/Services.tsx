import { HOW_TO } from '../data/howto.ts'
import { file } from '../lib/file.ts'
import { SPOTS, stand, stepSpot } from '../trip/spots.ts'
import { SIGNS } from '../ui/icons.tsx'

/** Under water. On a phone the steps take turns on one piece of glass, a wide window shows all three. The laundry floats past behind them. */
export function Services() {
  return (
    <section id="layanan" className="adegan" style={{ '--panjang': 1.2 + HOW_TO.length * 0.75 }} aria-labelledby="layanan-judul">
      <div className="panggung bawah-laut">
        <h2 id="layanan-judul" tabIndex={-1} data-air="" {...stand(SPOTS.layanan)}>Cara pesan</h2>
        <ol className="langkah-pesan">
          {HOW_TO.map(({ title, text, sign }, i) => (
            <li key={title} className="rambu kaca" {...stand(SPOTS.layanan, stepSpot(i, HOW_TO.length))}>
              <img src={file(`tanda/${SIGNS[sign]}.webp`)} alt="" width="240" height="240" />
              <h3><b>{i + 1}</b>{title}</h3>
              <p>{text}</p>
              <span className="urutan hanya-hp" aria-hidden="true">{HOW_TO.map((s, k) => <i key={s.title} className={k === i ? 'ini' : undefined} />)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
