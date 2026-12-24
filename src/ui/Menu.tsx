import { useState } from 'react'
import { useOrder } from '../state/order.ts'
import { jumpTo, useTrip, type SceneId } from '../trip/trip.ts'
import { Chat } from './icons.tsx'

const LINKS: [id: SceneId, label: string, scene: number][] = [['harga', 'Harga', 3], ['layanan', 'Layanan', 4], ['cabang', 'Cabang', 5]]

export function Menu() {
  const { setPicking } = useOrder()
  const [scene, setScene] = useState(0)
  useTrip((p) => setScene(Math.floor(p + 0.15)))
  return (
    <nav className="kain menu" aria-label="Menu utama">
      {LINKS.map(([id, label, at]) => (
        <a key={id} href={`#${id}`} aria-current={scene === at ? 'true' : undefined} onClick={(e) => {
          e.preventDefault()
          void jumpTo(id)
        }}>{label}</a>
      ))}
      <button type="button" className="tombol tombol-tinta tombol-kecil" onClick={() => setPicking(true)}><Chat /> <span>WhatsApp</span></button>
    </nav>
  )
}
