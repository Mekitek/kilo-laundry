import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PIECES, SERVICES } from '../src/data/services.ts'
import { SHOPS } from '../src/data/shops.ts'
import { file } from '../src/lib/file.ts'
import { estimate, firstPrice, formatRupiah } from '../src/lib/price.ts'
import { pieceMessage } from '../src/lib/whatsapp.ts'
import { withoutScript } from '../src/lib/withoutScript.ts'
import { readVisit } from '../src/state/visit.ts'

const pieces = PIECES.flatMap((group) => group.items.map((item) => ({ ...item, group: group.title })))

test('every price is a real amount and no name stands twice in one group', () => {
  assert.ok(SERVICES.length > 0 && pieces.length > 0)
  for (const n of [...SERVICES.map((s) => s.pricePerKilo), ...pieces.map((p) => p.price)]) assert.ok(n >= 1000 && n <= 100_000 && n % 500 === 0, String(n))
  assert.equal(new Set(SERVICES.map((s) => s.id)).size, SERVICES.length)
  assert.equal(new Set(SERVICES.map((s) => s.name)).size, SERVICES.length)
  assert.equal(new Set(pieces.map((p) => p.group + p.name)).size, pieces.length)
})
test('the hero names the service that the machine opens with, so that both numbers fit', () => {
  assert.equal(firstPrice(SERVICES), 'Regular Rp 7.000/kg')
  assert.equal(formatRupiah(estimate(SERVICES[0], 5, 'adi').total), 'Rp 35.000')
  assert.equal(firstPrice([]), null)
})
test('without scripts a visitor still reads all prices, hours and numbers', () => {
  const html = withoutScript()
  for (const s of SERVICES) assert.ok(html.includes(s.name) && html.includes(formatRupiah(s.pricePerKilo)), s.name)
  for (const p of pieces) assert.ok(html.includes(p.name) && html.includes(formatRupiah(p.price)), p.name)
  for (const shop of SHOPS) {
    for (const fact of [shop.name, shop.street, shop.phone, shop.maps.replaceAll('&', '&amp;'), ...shop.hoursText]) assert.ok(html.includes(fact), fact)
    assert.match(html, new RegExp(`https://wa\\.me/${shop.phone.replace(/\D/g, '').replace(/^0/, '62')}`))
  }
})
test('a file comes from its folder, or from inside the page when the page is one single file', () => {
  assert.equal(file('stills/a.webp', './', undefined), './stills/a.webp')
  assert.equal(file('stills/a.webp', './', { 'stills/a.webp': 'data:image/webp;base64,AA' }), 'data:image/webp;base64,AA')
  assert.equal(file('stills/b.webp', './', { 'stills/a.webp': 'data:,' }), './stills/b.webp')
})

test('somebody with a blanket or a doll does not send a message about kilos', () => {
  const text = pieceMessage(SHOPS[1])
  assert.match(text, /^Halo Kilo Laundry 2, saya mau laundry satuan\./)
  assert.doesNotMatch(text, /kilo[ao]n|kg/)
})
test('a page that comes back after WhatsApp still knows the chosen service, if it is still sold', () => {
  const kept = JSON.stringify({ service: 'express' })
  assert.equal(readVisit(kept, [], ['regular', 'express']).service, 'express')
  assert.equal(readVisit(kept, [], ['regular']).service, undefined)
})
