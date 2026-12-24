import { SERVICES } from '../data/services.ts'
import { file } from '../lib/file.ts'
import { cheapest, formatRupiah } from '../lib/price.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder } from '../state/order.ts'
import { jumpTo } from '../trip/trip.ts'
import { Chat } from '../ui/icons.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Still } from '../ui/Still.tsx'

export function Hero({ mode, onSwitch }: { mode: Mode; onSwitch?: () => void }) {
  const { setPicking } = useOrder(), from = cheapest(SERVICES)
  return (
    <section id="beranda" className="adegan" style={{ '--panjang': 1.5 }}>
      <div className="panggung">
        {mode === 'light' && <Still name="beranda" first />}
        <div className="kepala">
          <h1 tabIndex={-1} className="nama"><img className="logo" src={file('logo.svg')} alt="" width="494" height="434" fetchPriority="high" /><span>Kilo <br />Laundry</span></h1>
        </div>
        <Sheet mode={mode} side="penuh" className="pembuka">
          <div className="semboyan">
            <p className="tajuk">Laundry kiloan di Denpasar</p>
            <p>Dua cabang{from && <>, mulai <span className="utuh">{formatRupiah(from)}/kg</span></>}.</p>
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
