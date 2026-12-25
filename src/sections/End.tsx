import { FACTS_DATE, INSTAGRAM, SHOPS } from '../data/shops.ts'
import { useOrder } from '../state/order.ts'
import { SPOTS, stand } from '../trip/spots.ts'
import { Chat, Instagram } from '../ui/icons.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Roll } from '../ui/Roll.tsx'

const TITLE = <>Giliran <br />cucianmu.</>

export function End() {
  const { setPicking } = useOrder()
  return (
    <section id="selesai" className="adegan" style={{ '--panjang': 2.1 }} aria-label="Giliran cucianmu">
      <div className="panggung">
        <p className="sr-only">Kaus di dalam gelembung: bersih, wangi, rapi.</p>
        {/* For the keyboard, so it has a name but no words to see. Mouse and finger touch the bubble itself, see src/ui/Stage.tsx, which also says where it is. */}
        <button type="button" className="gelembung" data-bunyi="sendiri" aria-label="Pecahkan gelembungnya" {...stand(SPOTS.gelembung)} />
        <div className="kepala hanya-meja" {...stand(SPOTS.selesai)}><h2 tabIndex={-1} className="judul-akhir" data-air="">{TITLE}</h2></div>
        <Sheet side="kiri" className="penutup kaca" {...stand(SPOTS.selesai)}>
          <h2 tabIndex={-1} className="judul-akhir hanya-hp">{TITLE}</h2>
          <ul className="rating">
            {SHOPS.map((s) => (
              <li key={s.id}>
                <strong className="tajuk">{s.rating}</strong>
                <h3>{s.name}</h3>
                <p>dari 5 (<a target="_blank" rel="noopener" href={s.maps} aria-label={`${s.reviews} ulasan ${s.name} di Google Maps`}>{s.reviews} ulasan</a>)</p>
              </li>
            ))}
          </ul>
          <p className="kecil">Rating Google, {FACTS_DATE}</p>
          <div className="pasangan">
            <button type="button" className="tombol t-kuning" data-bunyi="buka" onClick={() => setPicking(true)}><Chat /><Roll>Pesan lewat WhatsApp</Roll></button>
            <a className="tombol t-garis" target="_blank" rel="noopener" href={INSTAGRAM}><Instagram /><Roll className="nama-ig">Instagram</Roll></a>
          </div>
        </Sheet>
      </div>
    </section>
  )
}
