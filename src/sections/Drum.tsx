import type { Mode } from '../state/decideMode.ts'
import { SPOTS, stand } from '../trip/spots.ts'
import { Sheet } from '../ui/Sheet.tsx'
import { Still } from '../ui/Still.tsx'

export function Drum({ mode }: { mode: Mode }) {
  return (
    <>
      <div id="menyelam" className="adegan hanya-3d" style={{ '--panjang': 1.6 }} aria-hidden="true" />
      <section id="tabung" className="adegan" style={{ '--panjang': 2.2 }} aria-labelledby="tabung-judul">
        <div className="panggung">
          {mode === 'light' && <Still name="tabung" />}
          <div className="kepala" {...stand(SPOTS.tabung)}><h2 id="tabung-judul" tabIndex={-1} className="judul-tabung" data-air="">Satu mesin,<br />satu customer.</h2></div>
          <Sheet side="kiri" className="kata kaca" {...stand(SPOTS.tabung)}><p>Sekali putar, isinya cucian satu orang saja. Punya kamu tidak bertemu kaus kaki tetangga.</p></Sheet>
        </div>
      </section>
    </>
  )
}
