import type { Mode } from '../state/decideMode.ts'
import { Still } from '../ui/Still.tsx'

export function Drum({ mode }: { mode: Mode }) {
  return (
    <>
      <div id="menyelam" className="adegan hanya-3d" style={{ '--panjang': 1.6 }} aria-hidden="true" />
      <section id="tabung" className="adegan" style={{ '--panjang': 2.2 }} aria-labelledby="tabung-judul">
        <div className="panggung flex flex-col">
          {mode === 'light' && <Still name="tabung" />}
          <h2 id="tabung-judul" tabIndex={-1} className="max-w-[8em] pt-4 text-[clamp(48px,8.6vw,132px)]!">Satu mesin, satu customer.</h2>
          <p className="mt-4 max-w-[24em] text-[clamp(18px,1.5vw,23px)]">Sekali putar, isinya cucian satu orang saja. Punya kamu tidak bertemu kaus kaki tetangga.</p>
        </div>
      </section>
    </>
  )
}
