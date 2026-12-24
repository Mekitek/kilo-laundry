import { useOrder } from '../state/order.ts'
import type { Mode } from '../state/decideMode.ts'
import { jumpTo } from '../trip/trip.ts'
import { Chat } from '../ui/icons.tsx'
import { Still } from '../ui/Still.tsx'

const Floating = ({ word, from }: { word: string; from: number }) => (
  <span className="block whitespace-nowrap">
    {[...word].map((letter, i) => <span key={i} className="huruf" style={{ '--i': i + from }}>{letter}</span>)}
  </span>
)

export function Hero({ mode, on3d }: { mode: Mode; on3d?: () => void }) {
  const { setPicking } = useOrder()
  return (
    <section id="beranda" className="adegan" style={{ '--panjang': 1.5 }}>
      <div className="panggung flex flex-col">
        {mode === 'light' && <Still name="beranda" first />}
        <h1 className="judul" tabIndex={-1}>
          <span className="sr-only">Kilo Laundry</span>
          <span aria-hidden="true"><Floating word="Kilo" from={0} /><Floating word="Laundry" from={4} /></span>
        </h1>
        <div className="semboyan">
          <p className="text-[clamp(19px,1.7vw,26px)] font-bold">Hemat - Bersih - Harum</p>
          <p className="max-w-[15em] min-[1000px]:max-w-none min-[1000px]:whitespace-nowrap text-[clamp(17px,1.35vw,21px)] leading-snug">Laundry kiloan di Denpasar, dua cabang.</p>
        </div>
        {mode === 'light' && on3d && <button type="button" className="tombol tombol-tinta tombol-kecil mt-5 self-start" onClick={on3d}>Lihat versi 3D</button>}
        <div className="mt-auto flex gap-3 max-[999px]:gap-2 max-[999px]:mb-1">
          <a className="tombol tombol-utama max-[999px]:flex-1 max-[999px]:px-2! max-[999px]:text-[16px]! max-[999px]:whitespace-nowrap" href="#harga" onClick={(e) => {
            e.preventDefault()
            void jumpTo('harga')
          }}>Hitung harga</a>
          <button type="button" className="tombol max-[999px]:flex-[1.5] max-[999px]:px-2! max-[999px]:text-[16px]! max-[999px]:whitespace-nowrap max-[999px]:[&_svg]:hidden" onClick={() => setPicking(true)}><Chat /> Pesan lewat WhatsApp</button>
        </div>
      </div>
    </section>
  )
}
