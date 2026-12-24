import { useEffect, useLayoutEffect, useRef } from 'react'
import { Counter } from './sections/Counter.tsx'
import { Drum } from './sections/Drum.tsx'
import { End } from './sections/End.tsx'
import { Hero } from './sections/Hero.tsx'
import { Services } from './sections/Services.tsx'
import { Shops } from './sections/Shops.tsx'
import { theLoader } from './loader/loader.ts'
import { useMode } from './state/mode.ts'
import { keepPlace, startTrip } from './trip/trip.ts'
import { Footer } from './ui/Footer.tsx'
import { Menu, MenuWater } from './ui/Menu.tsx'
import { PriceList } from './ui/PriceList.tsx'
import { ShopPicker } from './ui/ShopPicker.tsx'
import { Stage } from './ui/Stage.tsx'

export default function App() {
  const { mode, can3d, setMode, fail } = useMode()
  const shown = useRef(mode)
  useLayoutEffect(() => {
    if (mode === 'light') theLoader().hide()
    if (shown.current === mode) return
    shown.current = mode
    keepPlace()
  }, [mode])
  useEffect(() => startTrip(), [mode])
  const switchMode = can3d ? () => setMode(mode === '3d' ? 'light' : '3d') : undefined
  return (
    <div data-mode={mode}>
      <a className="tombol t-kuning lewati" href="#harga"><span>Langsung ke hitung harga</span></a>
      {mode === '3d' && <Stage onFail={fail} onLight={() => setMode('light')} />}
      <MenuWater />
      <main className="relative z-10">
        <Hero mode={mode} onSwitch={switchMode} />
        <Drum mode={mode} />
        <Counter mode={mode} />
        <Services mode={mode} />
        <Shops mode={mode} />
        <End mode={mode} />
      </main>
      <Footer switchLabel={mode === '3d' ? 'Pakai versi ringan' : 'Pakai versi 3D'} onSwitch={switchMode} />
      <Menu />
      <ShopPicker />
      <PriceList />
    </div>
  )
}
