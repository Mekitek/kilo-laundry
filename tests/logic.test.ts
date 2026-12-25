import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SHOPS } from '../src/data/shops.ts'
import type { Service } from '../src/data/services.ts'
import { formatKilo, parseKilo, toKilo } from '../src/lib/kilo.ts'
import { estimate, formatRupiah, termsText } from '../src/lib/price.ts'
import { shopStatus } from '../src/lib/hours.ts'
import { distanceKm, formatKm, suggestShop, tellsApart } from '../src/lib/distance.ts'
import { generalMessage, orderMessage, waLink } from '../src/lib/whatsapp.ts'

const [adi, pancoran] = SHOPS
const at = (iso: string) => new Date(iso)

test('reads kilos the way people type them', () => {
  assert.equal(parseKilo('5,5'), 5.5)
  assert.equal(parseKilo('5.5'), 5.5)
  assert.equal(parseKilo('5,5 kg'), 5.5)
  assert.equal(parseKilo(' 7 KG '), 7)
})
test('refuses text that is not a weight', () => {
  for (const bad of ['', '   ', 'abc', '-3', '5,5,5', 'kg', '1e3']) assert.equal(parseKilo(bad), null, JSON.stringify(bad))
})
test('keeps kilos on the half-kilo steps from 1 to 30', () => {
  assert.deepEqual([0, 1, 5.7, 5.8, 30, 100, NaN, Infinity].map((n) => toKilo(n)), [1, 1, 5.5, 6, 30, 30, 1, 30])
})
test('starts at the minimum weight when a service has one', () => {
  assert.equal(toKilo(1, 3), 3)
})
test('writes kilos with a comma', () => {
  assert.equal(formatKilo(5.5), '5,5')
  assert.equal(formatKilo(6), '6')
})

const wash: Service = { id: 'uji', name: 'Uji', pricePerKilo: 7000 }
test('multiplies price and kilos', () => {
  assert.deepEqual(estimate(wash, 5.5, 'adi'), { total: 38500, billed: 5.5 })
})
test('bills full kilos when the shop rounds up', () => {
  assert.deepEqual(estimate({ ...wash, roundTo: 1 }, 5.5, 'adi'), { total: 42000, billed: 6 })
})
test('bills the minimum weight', () => {
  assert.deepEqual(estimate({ ...wash, minKilo: 3 }, 1, 'adi'), { total: 21000, billed: 3 })
})
test('the small print of a price shows what is known for the chosen shop, and nothing else', () => {
  const one: Service = { ...wash, minKilo: 2, finish: '2 hari' }
  assert.equal(termsText(one, 'adi'), 'mulai 2 kg, selesai 2 hari')
  assert.equal(termsText({ ...one, perShop: { pancoran: { minKilo: 2.5, finish: '3 hari' } } }, 'pancoran'), 'mulai 2,5 kg, selesai 3 hari')
  assert.equal(termsText(wash, 'adi'), '')
})
test('uses the price of the chosen shop', () => {
  const s = { ...wash, perShop: { pancoran: { pricePerKilo: 8000 } } }
  assert.equal(estimate(s, 2, 'pancoran').total, 16000)
  assert.equal(estimate(s, 2, 'adi').total, 14000)
})
test('writes rupiah with dots', () => {
  assert.equal(formatRupiah(38500), 'Rp 38.500')
  assert.equal(formatRupiah(1250000), 'Rp 1.250.000')
})

test('open in the middle of the day', () => {
  assert.deepEqual(shopStatus(adi, at('2026-12-24T03:00:00Z')), { open: true, text: 'Buka sekarang, tutup 20.00' })
})
test('closed from the closing minute on', () => {
  assert.equal(shopStatus(adi, at('2026-12-24T11:59:00Z')).open, true)
  assert.deepEqual(shopStatus(adi, at('2026-12-24T12:00:00Z')), { open: false, text: 'Tutup, buka besok 08.00' })
})
test('early morning says today, not tomorrow', () => {
  assert.deepEqual(shopStatus(adi, at('2026-12-23T23:30:00Z')), { open: false, text: 'Tutup, buka hari ini 08.00' })
})
test('follows the shop calendar around midnight and on Saturday', () => {
  assert.equal(shopStatus(pancoran, at('2026-12-25T11:30:00Z')).text, 'Tutup, buka besok 09.00')
  assert.equal(shopStatus(pancoran, at('2026-12-25T16:30:00Z')).text, 'Tutup, buka hari ini 09.00')
  assert.equal(shopStatus(pancoran, at('2026-12-26T00:45:00Z')).open, false)
  assert.equal(shopStatus(pancoran, at('2026-12-27T00:45:00Z')).open, true)
})

test('measures the distance between the two shops', () => {
  const km = distanceKm(adi, pancoran)
  assert.ok(km > 2.8 && km < 2.95, String(km))
  assert.equal(formatKm(km), '2,9 km')
  assert.equal(formatKm(0.42), '400 m')
})
test('suggests the nearest shop when the place is known', () => {
  assert.equal(suggestShop(SHOPS, at('2026-12-24T03:00:00Z'), { lat: -8.69, lng: 115.23 }), 'pancoran')
  assert.equal(suggestShop(SHOPS, at('2026-12-24T03:00:00Z'), { lat: -8.68, lng: 115.2 }), 'adi')
})
test('a rough place does not name a nearest shop', () => {
  const near2 = { lat: -8.69, lng: 115.23 }, between = { lat: -8.6857, lng: 115.2166 }
  assert.equal(tellsApart(SHOPS, near2, 30), true)
  assert.equal(tellsApart(SHOPS, near2, 5000), false)
  assert.equal(tellsApart(SHOPS, between, 400), false)
})
test('suggests the shop that is open when the place is not known', () => {
  assert.equal(suggestShop(SHOPS, at('2026-12-24T00:10:00Z'), null), 'adi')
  assert.equal(suggestShop([pancoran, adi], at('2026-12-24T00:10:00Z'), null), 'adi')
})
test('suggests the first shop when both are closed', () => {
  assert.equal(suggestShop(SHOPS, at('2026-12-24T16:00:00Z'), null), 'adi')
})

test('asks for the price while no price is confirmed', () => {
  const text = orderMessage({ shop: pancoran, kilo: 5.5, service: null })
  assert.match(text, /Kilo Laundry 2/)
  assert.match(text, /5,5 kg/)
  assert.match(text, /Mohon info harganya/)
  assert.doesNotMatch(text, /Rp|NaN|undefined/)
})
test('puts service and estimate in the message', () => {
  const text = orderMessage({ shop: adi, kilo: 5.5, service: wash })
  assert.match(text, /Layanan: Uji/)
  assert.match(text, /Rp 38\.500/)
})
test('the message fits at any hour, also after closing time', () => {
  assert.doesNotMatch(orderMessage({ shop: adi, kilo: 5, service: wash }), /hari ini|besok/)
})
test('links to the right WhatsApp number and keeps the text whole', () => {
  const url = new URL(waLink(adi, 'Halo & salam\n5,5 kg'))
  assert.equal(url.origin + url.pathname, 'https://wa.me/6281934992684')
  assert.equal(url.searchParams.get('text'), 'Halo & salam\n5,5 kg')
  assert.match(waLink(pancoran, 'x'), /^https:\/\/wa\.me\/6287860213682\?text=/)
})

test('a visitor in another time zone sees the same shop hours', () => {
  const home = process.env.TZ
  for (const zone of ['America/New_York', 'Pacific/Kiritimati', 'Asia/Makassar', 'UTC']) {
    process.env.TZ = zone
    assert.equal(new Date(2026, 11, 24).getTimezoneOffset() === 300, zone === 'America/New_York', `zone ${zone} is really set`)
    assert.equal(shopStatus(adi, at('2026-12-24T03:00:00Z')).text, 'Buka sekarang, tutup 20.00', zone)
    assert.equal(shopStatus(pancoran, at('2026-12-25T16:30:00Z')).text, 'Tutup, buka hari ini 09.00', zone)
  }
  if (home === undefined) delete process.env.TZ
  else process.env.TZ = home
})

test('somebody who chose nothing does not order five kilos', () => {
  for (const service of [wash, null]) {
    const text = generalMessage({ shop: adi, kilo: 5, service, chosen: false })
    assert.match(text, /Halo Kilolaundry, saya mau laundry kiloan\./)
    assert.doesNotMatch(text, /\d|kg|Rp|Layanan|Berat/)
  }
  assert.equal(generalMessage({ shop: adi, kilo: 7.5, service: wash, chosen: true }), orderMessage({ shop: adi, kilo: 7.5, service: wash }))
})
