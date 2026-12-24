import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { SERVICES } from '../data/services.ts'
import { SHOPS, type LatLng, type ShopId } from '../data/shops.ts'
import { suggestShop, tellsApart } from '../lib/distance.ts'
import { toKilo } from '../lib/kilo.ts'
import { termsAt } from '../lib/price.ts'
import { OrderContext, type LocateState, type Order } from './order.ts'

/** Sits above the 3D/light switch, so the chosen kilos survive a change of version. */
export function OrderProvider({ children }: { children: ReactNode }) {
  const [rawKilo, setRawKilo] = useState(5)
  const [serviceId, setService] = useState(SERVICES[0]?.id)
  const [picked, setShop] = useState<ShopId | null>(null)
  const [here, setHere] = useState<LatLng | null>(null)
  const [locateState, setLocateState] = useState<LocateState>('idle')
  const [picking, setPicking] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const tick = () => setNow(new Date())
    const timer = setInterval(tick, 20_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const order = useMemo<Order>(() => {
    const suggested = suggestShop(SHOPS, now, here)
    const shop = picked ?? suggested
    const service = SERVICES.find((s) => s.id === serviceId) ?? null
    return {
      kilo: toKilo(rawKilo, service ? termsAt(service, shop).minKilo : undefined),
      setKilo: setRawKilo,
      service,
      setService,
      shop,
      setShop,
      suggested,
      now,
      here,
      locateState,
      locate() {
        if (!navigator.geolocation) return setLocateState('failed')
        setLocateState('busy')
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            const place = { lat: coords.latitude, lng: coords.longitude }
            if (!tellsApart(SHOPS, place, coords.accuracy)) return setLocateState('rough')
            setHere(place)
            setShop(null)
            setLocateState('ok')
          },
          (error) => setLocateState(error.code === error.PERMISSION_DENIED ? 'denied' : 'failed'),
          { timeout: 12_000, maximumAge: 300_000 },
        )
      },
      picking,
      setPicking,
    }
  }, [rawKilo, serviceId, picked, here, locateState, picking, now])

  return <OrderContext value={order}>{children}</OrderContext>
}
