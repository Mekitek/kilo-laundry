import { useRef, useState } from 'react'
import { stretchFor } from '../lib/lens.ts'
import { useOrder } from '../state/order.ts'
import { darkBehind } from '../trip/spots.ts'
import { jumpTo, useTrip, type SceneId } from '../trip/trip.ts'
import { Chat, Pin, Steps, Tag } from './icons.tsx'
import { SoundButton } from './SoundButton.tsx'

const LINKS: [id: SceneId, label: string, scene: number, Sign: () => React.ReactNode][] = [['harga', 'Harga', 3, Tag], ['layanan', 'Caranya', 4, Steps], ['cabang', 'Cabang', 5, Pin]]
const jump = (id: SceneId) => (e: React.MouseEvent) => {
  e.preventDefault()
  void jumpTo(id)
}

export function Menu() {
  const { setPicking } = useOrder()
  const [scene, setScene] = useState(0), [deep, setDeep] = useState(false), menu = useRef<HTMLElement>(null)
  /** The dark drop: over which link it lies (null: none), where it was last, and the side that goes first. */
  const [drop, setDrop] = useState<{ over: number | null; last: number; side?: string }>({ over: null, last: 0 })
  useTrip((p) => {
    const next = Math.floor(p + 0.15), i = LINKS.findIndex(([, , at]) => at === next), over = i < 0 ? null : i
    setScene(next)
    setDrop((was) => (was.over === over ? was : { over, last: over ?? was.last, side: over === null ? undefined : stretchFor(was.over, over) }))
    setDeep(darkBehind(p, document.querySelector('.kaki')!.getBoundingClientRect().top, menu.current!.offsetTop))
  })
  return (
    <nav ref={menu} className="menu kaca" data-dalam={deep ? '' : undefined} aria-label="Menu utama">
      <a className="merek" href="#beranda" onClick={jump('beranda')}><span>Kilo Laundry</span></a>
      <ul>
        {LINKS.map(([id, label, , Sign], i) => (
          <li key={id}><a href={`#${id}`} aria-current={drop.over === i ? 'true' : undefined} onClick={jump(id)}><Sign /><span>{label}</span></a></li>
        ))}
        <li className="tetes" role="presentation" data-ada={drop.over === null ? undefined : ''} data-arah={drop.side} style={{ '--ke': drop.last }} />
      </ul>
      <button type="button" data-bunyi="buka" data-hilang={[0, 3, 6, 7].includes(scene) ? 'ya' : ''} onClick={() => setPicking(true)}><Chat /><span>WhatsApp</span></button>
      <SoundButton />
    </nav>
  )
}
