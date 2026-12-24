import { useRef, useState } from 'react'
import { useOrder } from '../state/order.ts'
import { darkBehind } from '../trip/spots.ts'
import { jumpTo, useTrip, type SceneId } from '../trip/trip.ts'
import { Chat } from './icons.tsx'
import { SoundButton } from './SoundButton.tsx'

const LINKS: [id: SceneId, label: string, scene: number][] = [['harga', 'Harga', 3], ['layanan', 'Caranya', 4], ['cabang', 'Cabang', 5]]
const jump = (id: SceneId) => (e: React.MouseEvent) => {
  e.preventDefault()
  void jumpTo(id)
}

export function Menu() {
  const { setPicking } = useOrder()
  const [scene, setScene] = useState(0), [deep, setDeep] = useState(false), menu = useRef<HTMLElement>(null)
  useTrip((p) => {
    setScene(Math.floor(p + 0.15))
    setDeep(darkBehind(p, document.querySelector('.kaki')!.getBoundingClientRect().top, menu.current!.offsetTop))
  })
  return (
    <nav ref={menu} className="menu kaca" data-dalam={deep ? '' : undefined} aria-label="Menu utama">
      <a className="merek" href="#beranda" onClick={jump('beranda')}><span>Kilo Laundry</span></a>
      <ul>
        {LINKS.map(([id, label, at]) => (
          <li key={id}><a href={`#${id}`} aria-current={scene === at ? 'true' : undefined} onClick={jump(id)}><span>{label}</span></a></li>
        ))}
      </ul>
      <button type="button" className="tombol t-garis bundar" data-hilang={[0, 3, 6, 7].includes(scene) ? 'ya' : ''} onClick={() => setPicking(true)}><Chat /><span>WhatsApp</span></button>
      <SoundButton />
    </nav>
  )
}
