import { SERVICES } from '../data/services.ts'
import { file } from '../lib/file.ts'
import { firstPrice } from '../lib/price.ts'
import type { Mode } from '../state/decideMode.ts'
import { useOrder } from '../state/order.ts'
import { SPOTS, stand } from '../trip/spots.ts'
import { jumpTo } from '../trip/trip.ts'
import { Chat } from '../ui/icons.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Still } from '../ui/Still.tsx'
import { Roll } from '../ui/Roll.tsx'

export function Hero({ mode, onSwitch }: { mode: Mode; onSwitch?: () => void }) {
  const { setPicking } = useOrder(), price = firstPrice(SERVICES)
  return (
    <section id="beranda" className="adegan" style={{ '--panjang': 1.5 }}>
      <div className="panggung">
        {mode === 'light' && <Still name="beranda" first />}
        <div className="kepala" {...stand(SPOTS.beranda)}>
          <h1 tabIndex={-1} className="nama" data-air=""><img className="logo" src={file('logo.svg')} alt="" width="494" height="434" fetchPriority="high" /><span>Kilo <br />Laundry</span></h1>
        </div>
        <Sheet side="penuh" className="pembuka">
          <div className="semboyan kaca" {...stand(SPOTS.beranda)}>
            <p className="tajuk">Laundry kiloan di Denpasar</p>
            <p>Dua cabang{price && <>, <span className="utuh">{price}</span></>}.</p>
            {onSwitch && <button type="button" className="tautan" onClick={onSwitch}>{mode === '3d' ? 'Versi ringan' : 'Versi 3D'}</button>}
          </div>
          <div className="pasangan" {...stand(SPOTS.beranda)}>
            <a className="tombol t-kuning" href="#harga" onClick={(e) => {
              e.preventDefault()
              void jumpTo('harga')
            }}><Roll>Hitung harga</Roll></a>
            <button type="button" className="tombol t-garis t-lepas" data-bunyi="buka" onClick={() => setPicking(true)}><Chat /><Roll>Pesan lewat <br />WhatsApp</Roll></button>
          </div>
        </Sheet>
      </div>
    </section>
  )
}
