import { useState } from 'react'
import { useOrder } from '../state/order.ts'
import { jumpTo, useTrip, type SceneId } from '../trip/trip.ts'
import { Chat } from './icons.tsx'
import { SoundButton } from './SoundButton.tsx'

const LINKS: [id: SceneId, label: string, scene: number][] = [['harga', 'Harga', 3], ['layanan', 'Caranya', 4], ['cabang', 'Cabang', 5]]
/** Pale foam in the drum, violet at sunset, blue everywhere else. */
const waterAt = (p: number) => (p > 1.86 && p < 2.8 ? 'busa' : p > 5.75 ? 'senja' : 'laut')
const jump = (id: SceneId) => (e: React.MouseEvent) => {
  e.preventDefault()
  void jumpTo(id)
}

/** The deep water at the bottom of the screen. Lies behind the words of the page; the menu itself stands before them. */
export function MenuWater() {
  const [water, setWater] = useState('laut')
  useTrip((p) => setWater(waterAt(p)))
  return <div className="permukaan" data-air={water} aria-hidden="true"><i className="laut" /><i className="busa" /><i className="senja" /></div>
}

export function Menu() {
  const { setPicking } = useOrder()
  const [scene, setScene] = useState(0), [water, setWater] = useState('laut')
  useTrip((p) => {
    setScene(Math.floor(p + 0.15))
    setWater(waterAt(p))
  })
  return (
    <nav className="menu" data-air={water} aria-label="Menu utama">
      <i className="busa" /><i className="senja" />
      <a className="merek" href="#beranda" onClick={jump('beranda')}><span>Kilo Laundry</span></a>
      <ul>
        {LINKS.map(([id, label, at]) => (
          <li key={id}><a href={`#${id}`} aria-current={scene === at ? 'true' : undefined} onClick={jump(id)}><span>{label}</span></a></li>
        ))}
      </ul>
      <button type="button" className="tombol t-garis bundar" data-ada={[0, 3, 6, 7].includes(scene) ? '' : undefined} onClick={() => setPicking(true)}><Chat /><span>WhatsApp</span></button>
      <SoundButton />
    </nav>
  )
}
