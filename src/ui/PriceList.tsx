import { useEffect, useRef } from 'react'
import { PIECES, PRICES_DATE, SERVICES } from '../data/services.ts'
import { SHOPS } from '../data/shops.ts'
import { formatRupiah, termsAt, termsText } from '../lib/price.ts'
import { pieceMessage, waLink } from '../lib/whatsapp.ts'
import { useOrder } from '../state/order.ts'
import { Dialog } from './Dialog.tsx'
import { Chat } from './icons.tsx'
import { Live } from './Live.tsx'
import { Roll } from './Roll.tsx'

/** All prices. A tap on one per kilo puts it in the counter. */
export function PriceList() {
  const { listing, setListing, service, setService, shop: shopId } = useOrder()
  const shop = SHOPS.find((s) => s.id === shopId)!
  const list = useRef<HTMLDivElement>(null)
  const close = () => setListing(null)
  useEffect(() => {
    const box = list.current!
    if (listing) box.scrollTop = listing === 'piece' ? (box.children[1] as HTMLElement).offsetTop - (box.children[0] as HTMLElement).offsetTop : 0
  }, [listing])
  return (
    <Dialog open={listing !== null} onClose={close} name="daftar" title="Daftar harga">
      <p>Tekan layanan kiloan untuk menghitungnya. Berat dan harga pasti dihitung di toko.</p>
      <div ref={list} className="isi">
        <section>
          <h3>Cuci dan setrika <small>per kilo</small></h3>
          <ul>
            {SERVICES.map((s) => {
              const small = termsText(s, shopId)
              return (
                <li key={s.id}>
                  <button type="button" data-bunyi="tutup" aria-pressed={s.id === service?.id} onClick={() => {
                    setService(s.id)
                    close()
                  }}>
                    <span>{s.name}{small && <small key={small}>{small}</small>}</span><b><Live>{formatRupiah(termsAt(s, shopId).pricePerKilo)}</Live></b>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        {PIECES.map((group) => (
          <section key={group.title}>
            <h3>{group.title} <small>per satuan</small></h3>
            <ul>{group.items.map((item) => <li key={item.name}><span>{item.name}</span><b>{formatRupiah(item.price)}</b></li>)}</ul>
          </section>
        ))}
        <p className="kecil">Harga per {PRICES_DATE}.</p>
      </div>
      <div className="langkah">
        <a className="tombol t-kuning" target="_blank" rel="noopener" href={waLink(shop, pieceMessage(shop))}><Chat /><Roll key={shop.id}>Pesan satuan <br />ke {shop.name}</Roll></a>
        <button type="button" className="tombol t-garis" data-bunyi="tutup" onClick={close}><Roll>Tutup</Roll></button>
      </div>
    </Dialog>
  )
}
