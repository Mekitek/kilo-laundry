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

export function Hero({ mode }: { mode: Mode }) {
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
          <p className="max-w-[15em] text-[clamp(17px,1.35vw,21px)] leading-snug">Laundry kiloan di Denpasar, dua cabang.</p>
        </div>
        <div className="mt-auto flex gap-3 max-[759px]:gap-2 max-[759px]:mb-1">
          <a className="tombol tombol-utama max-[759px]:flex-1 max-[759px]:px-2! max-[759px]:text-[16px]! max-[759px]:whitespace-nowrap" href="#harga" onClick={(e) => {
            e.preventDefault()
            void jumpTo('harga')
          }}>Hitung harga</a>
          <button type="button" className="tombol max-[759px]:flex-[1.5] max-[759px]:px-2! max-[759px]:text-[16px]! max-[759px]:whitespace-nowrap max-[759px]:[&_svg]:hidden" onClick={() => setPicking(true)}><Chat /> Pesan lewat WhatsApp</button>
        </div>
      </div>
    </section>
  )
}
