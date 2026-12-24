import { useEffect, useLayoutEffect, useState } from 'react'
import { Counter } from './sections/Counter.tsx'
import { Drum } from './sections/Drum.tsx'
import { End } from './sections/End.tsx'
import { Hero } from './sections/Hero.tsx'
import { Services } from './sections/Services.tsx'
import { Shops } from './sections/Shops.tsx'
import { WAITS } from './lib/restart.ts'
import { theLoader } from './loader/loader.ts'
import { jumpTo, startTrip } from './trip/trip.ts'
import { Footer } from './ui/Footer.tsx'
import { Menu } from './ui/Menu.tsx'
import { NoSea } from './ui/NoSea.tsx'
import { PriceList } from './ui/PriceList.tsx'
import { ShopPicker } from './ui/ShopPicker.tsx'
import { Stage } from './ui/Stage.tsx'
import { Roll } from './ui/Roll.tsx'
import { fillOnTap } from './ui/fill.ts'

function Page({ onStop }: { onStop: (why: string) => void }) {
  useEffect(() => startTrip(), [])
  useEffect(fillOnTap, [])
  return (
    <div className="situs">
      <a className="tombol t-kuning lewati" href="#harga" onClick={(e) => {
        e.preventDefault()
        void jumpTo('harga')
      }}><Roll>Langsung ke hitung harga</Roll></a>
      <Stage onStop={onStop} />
      <main className="relative z-10">
        <Hero />
        <Drum />
        <Counter />
        <Services />
        <Shops />
        <End />
      </main>
      <Footer />
      <Menu />
      <ShopPicker />
      <PriceList />
    </div>
  )
}

export default function App() {
  // Not asked here if the browser gives graphics: it can say no for a moment and yes a second later. The stage asks with patience.
  const ever = 'WebGL2RenderingContext' in window
  const [why, setWhy] = useState(ever ? null : 'WebGL 2'), [cards, setCards] = useState(0)
  useLayoutEffect(() => {
    if (why !== null) theLoader().hide()
  }, [why])
  if (why !== null) return <NoSea why={why} waits={ever ? WAITS.slice(cards - 1) : []} onSea={() => setWhy(null)} />
  return <Page onStop={(reason) => {
    setCards((n) => n + 1)
    setWhy(reason)
  }} />
}
