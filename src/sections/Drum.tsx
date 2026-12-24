import type { Mode } from '../state/decideMode.ts'
import { Still } from '../ui/Still.tsx'

export function Drum({ mode }: { mode: Mode }) {
  return (
    <>
      <div id="menyelam" className="adegan hanya-3d" style={{ '--panjang': 1.6 }} aria-hidden="true" />
      <section id="tabung" className="adegan" style={{ '--panjang': 2.2 }} aria-labelledby="tabung-judul">
        <div className="panggung flex flex-col">
          {mode === 'light' && <Still name="tabung" />}
          <h2 id="tabung-judul" tabIndex={-1} className="pt-4 text-[min(11.3vw,84px,15svh)]! min-[1000px]:text-[clamp(56px,7.4vw,118px)]!"><span className="block">Satu mesin,</span> <span className="block whitespace-nowrap">satu customer.</span></h2>
          <p className="kain mt-5 max-w-[21em] self-start px-5 py-4 text-[clamp(17px,1.4vw,21px)] leading-snug">Sekali putar, isinya cucian satu orang saja. Punya kamu tidak bertemu kaus kaki tetangga.</p>
        </div>
      </section>
    </>
  )
}
