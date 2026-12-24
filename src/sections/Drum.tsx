import type { Mode } from '../state/decideMode.ts'
import { Sheet } from '../ui/Sheet.tsx'
import { Still } from '../ui/Still.tsx'

export function Drum({ mode }: { mode: Mode }) {
  return (
    <>
      <div id="menyelam" className="adegan hanya-3d" style={{ '--panjang': 1.6 }} aria-hidden="true" />
      <section id="tabung" className="adegan" style={{ '--panjang': 2.2 }} aria-labelledby="tabung-judul">
        <div className="panggung">
          {mode === 'light' && <Still name="tabung" />}
          <div className="kepala"><h2 id="tabung-judul" tabIndex={-1} className="judul-tabung">Satu mesin,<br />satu customer.</h2></div>
          <Sheet mode={mode} water="busa" side="kiri" className="kata"><p>Sekali putar, isinya cucian satu orang saja. Punya kamu tidak bertemu kaus kaki tetangga.</p></Sheet>
        </div>
      </section>
    </>
  )
}
