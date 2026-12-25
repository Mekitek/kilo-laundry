import { useEffect, useRef, useState } from 'react'
import { SERVICES } from '../data/services.ts'
import { SHOPS } from '../data/shops.ts'
import { firstPrice } from '../lib/price.ts'
import { hasWebgl2 } from '../lib/webgl.ts'
import { generalMessage, waLink } from '../lib/whatsapp.ts'
import { useOrder } from '../state/order.ts'
import { Chat } from './icons.tsx'
import { Roll } from './Roll.tsx'
import { Status } from './Status.tsx'

/**
 * Instead of the page, while the device shows no 3D. Nobody with laundry shall stand before a closed door.
 * It asks for graphics again after each of the waits, and when somebody comes back to the page. onSea: there they are.
 */
export function NoSea({ why, waits, onSea }: { why: string; waits: readonly number[]; onSea: () => void }) {
  const { kilo, service, chosen } = useOrder(), price = firstPrice(SERVICES)
  const [left, setLeft] = useState(waits.length), first = useRef({ waits, onSea })
  useEffect(() => {
    const { waits, onSea } = first.current
    if (!waits.length) return
    let timer: ReturnType<typeof setTimeout>
    const look = () => void (!document.hidden && hasWebgl2() && onSea())
    const next = (i: number) => {
      setLeft(waits.length - i)
      if (i < waits.length) timer = setTimeout(() => {
        next(i + 1)
        look()
      }, waits[i])
    }
    next(0)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  return (
    <main className="tanpa-laut">
      <div className="kaca">
        <h1>Lautnya belum bisa tampil.</h1>
        <p>{left ? <span key="lagi">Halaman Kilo Laundry ini 3D, dan browser ini sedang tidak memberi ruang untuk gambarnya. Kami coba lagi sendiri sebentar lagi.</span> : <span key="tidak">Halaman Kilo Laundry ini 3D, dan browser ini tidak bisa menampilkannya. Coba muat ulang, atau buka di Chrome terbaru.</span>}</p>
        <button type="button" className="tombol t-garis" onClick={() => location.reload()}><Roll>Muat ulang</Roll></button>
        <p>Pesan laundry tetap bisa lewat WhatsApp{price ? `, ${price}` : ''}.</p>
        <ul>
          {SHOPS.map((shop) => (
            <li key={shop.id}>
              <h2>{shop.name}</h2>
              <p>{shop.street}</p>
              <p className="tajuk"><Status shop={shop} /></p>
              <a className="tombol t-kuning nomor" target="_blank" rel="noopener" href={waLink(shop, generalMessage({ shop, kilo, service, chosen }))}><Chat /><span className="sr-only">WhatsApp</span><Roll>{shop.phone}</Roll></a>
            </li>
          ))}
        </ul>
        <p className="sebab" lang="en">{why}</p>
      </div>
    </main>
  )
}
