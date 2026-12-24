export type ShopId = 'adi' | 'pancoran'
export type LatLng = { lat: number; lng: number }
export type Shop = LatLng & {
  id: ShopId
  name: string
  street: string
  area: string
  /** Open and close per day, 0 = Sunday, Bali time. */
  hours: [open: string, close: string][]
  hoursText: string[]
  /** As people read it. */
  phone: string
  maps: string
  rating: string
  reviews: number
}
const week = (open: string, close: string, saturday = open): Shop['hours'] =>
  Array.from({ length: 7 }, (_, day) => [day === 6 ? saturday : open, close])

/** Source: public Google Maps listings, read on FACTS_DATE. */
export const FACTS_DATE = '24 Desember 2026'
export const INSTAGRAM = 'https://www.instagram.com/kilolaundrydenpasar/'
export const SHOPS: [Shop, Shop] = [
  {
    id: 'adi',
    name: 'Kilolaundry',
    street: 'Jl. Pulau Adi No.23',
    area: 'Dauh Puri Kauh, Denpasar Barat 80113',
    hours: week('08.00', '20.00'),
    hoursText: ['Setiap hari 08.00 - 20.00'],
    phone: '0819-3499-2684',
    lat: -8.6817004,
    lng: 115.2042233,
    maps: 'https://www.google.com/maps?cid=16426170495293146684',
    rating: '4,5',
    reviews: 33,
  },
  {
    id: 'pancoran',
    name: 'Kilo Laundry 2',
    street: 'Jl. Tukad Pancoran II, Gang Lestari 2x No.40',
    area: 'Dauh Puri Klod, Denpasar Barat 80225',
    hours: week('08.30', '19.00', '09.00'),
    hoursText: ['Minggu sampai Jumat 08.30 - 19.00', 'Sabtu 09.00 - 19.00'],
    phone: '0878-6021-3682',
    lat: -8.6896746,
    lng: 115.229045,
    maps: 'https://www.google.com/maps?cid=6739810603351531420',
    rating: '5,0',
    reviews: 18,
  },
]
