import type { Shop } from '../data/shops.ts'

const bali = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Makassar', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

let asked = -1, clock = { day: 0, minutes: 0 }
/** The 3D scene asks in every picture, so the answer is kept for as long as the minute lasts. */
function baliClock(now: Date) {
  const minute = Math.floor(now.getTime() / 60_000)
  if (minute === asked) return clock
  asked = minute
  const part = Object.fromEntries(bali.formatToParts(now).map((p) => [p.type, p.value]))
  clock = { day: DAYS.indexOf(part.weekday), minutes: Number(part.hour) * 60 + Number(part.minute) }
  return clock
}
const minutesOf = (time: string) => {
  const [h, m] = time.split('.').map(Number)
  return h * 60 + m
}

/** Open or closed right now, counted in Bali time wherever the visitor is. */
export function shopStatus(shop: Shop, now: Date): { open: boolean; text: string } {
  const { day, minutes } = baliClock(now)
  const [open, close] = shop.hours[day]
  if (minutes < minutesOf(open)) return { open: false, text: `Tutup, buka hari ini ${open}` }
  if (minutes < minutesOf(close)) return { open: true, text: `Buka sekarang, tutup ${close}` }
  return { open: false, text: `Tutup, buka besok ${shop.hours[(day + 1) % 7][0]}` }
}
