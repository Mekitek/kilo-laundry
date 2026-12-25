import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { SERVICES } from '../data/services.ts'
import { SHOPS, type LatLng, type ShopId } from '../data/shops.ts'
import { suggestShop, tellsApart } from '../lib/distance.ts'
import { toKilo } from '../lib/kilo.ts'
import { termsAt } from '../lib/price.ts'
import { OrderContext, type LocateState, type Order } from './order.ts'
import { note, resumed } from './visit.ts'

/** Sits above the 3D/light switch, so the chosen kilos survive a change of version. */
export function OrderProvider({ children }: { children: ReactNode }) {
  const [rawKilo, setRawKilo] = useState(resumed.kilo ?? 5)
  const [serviceId, setServiceId] = useState(resumed.service ?? SERVICES[0]?.id)
  const [chosen, setChosen] = useState(resumed.chosen ?? false)
  const [picked, setShop] = useState<ShopId | null>(resumed.shop ?? null)
  const [here, setHere] = useState<LatLng | null>(null)
  const [locateState, setLocateState] = useState<LocateState>('idle')
  const [picking, setPicking] = useState(false)
  const [listing, setListing] = useState<Order['listing']>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => note({ kilo: rawKilo, shop: picked, service: serviceId, chosen }), [rawKilo, picked, serviceId, chosen])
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
      setKilo(n, chosen = true) {
        setRawKilo(n)
        setChosen(chosen)
      },
      service,
      setService(id) {
        setServiceId(id)
        setChosen(true)
      },
      chosen,
      shop,
      setShop,
      suggested,
      now,
      here,
      locateState,
      locate() {
        if (locateState === 'busy') return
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
          // Always a new look: an old rough answer would come back for ever. After one that did not help, GPS may take part.
          { timeout: 12_000, maximumAge: 0, enableHighAccuracy: locateState === 'rough' || locateState === 'failed' },
        )
      },
      picking,
      setPicking,
      listing,
      setListing,
    }
  }, [rawKilo, serviceId, chosen, picked, here, locateState, picking, listing, now])

  return <OrderContext value={order}>{children}</OrderContext>
}
