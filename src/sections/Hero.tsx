import { SERVICES } from '../data/services.ts'
import { cheapest, formatRupiah } from '../lib/price.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder } from '../state/order.ts'
import { jumpTo } from '../trip/trip.ts'
import { Chat } from '../ui/icons.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Still } from '../ui/Still.tsx'

const Floating = ({ word, from }: { word: string; from: number }) => (
  <span className="kata-besar">
    {[...word].map((letter, i) => <span key={i} className="huruf" style={{ '--i': i + from }}>{letter}</span>)}
  </span>
)

export function Hero({ mode, onSwitch }: { mode: Mode; onSwitch?: () => void }) {
  const { setPicking } = useOrder(), from = cheapest(SERVICES)
  return (
    <section id="beranda" className="adegan" style={{ '--panjang': 1.5 }}>
      <div className="panggung">
        {mode === 'light' && <Still name="beranda" first />}
        <div className="kepala">
          <h1 tabIndex={-1}>
            <span className="sr-only">Kilo Laundry</span>
            <span aria-hidden="true" className="nama"><Floating word="Kilo" from={0} /><Floating word="Laundry" from={4} /></span>
          </h1>
        </div>
        <Sheet mode={mode} side="penuh" className="pembuka">
          <div className="semboyan">
            <p className="tiga"><span className="tajuk">Hemat</span> <i /> <span className="tajuk">Bersih</span> <i /> <span className="tajuk">Harum</span></p>
            <p>Laundry kiloan di Denpasar<span className="hanya-meja">, dua cabang</span>{from && <>, mulai <span className="utuh">{formatRupiah(from)}</span></>}.</p>
            {onSwitch && <button type="button" className="tautan" onClick={onSwitch}>{mode === '3d' ? 'Versi ringan' : 'Versi 3D'}</button>}
          </div>
          <div className="pasangan">
            <a className="tombol t-kuning" href="#harga" onClick={(e) => {
              e.preventDefault()
              void jumpTo('harga')
            }}><span>Hitung harga</span></a>
            <button type="button" className="tombol t-garis" onClick={() => setPicking(true)}><Chat /><span>Pesan lewat <br />WhatsApp</span></button>
          </div>
        </Sheet>
      </div>
    </section>
  )
}
