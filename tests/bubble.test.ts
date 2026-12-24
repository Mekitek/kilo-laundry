// The bubble around the clean shirt: a hand pushes it, a click pops it, and it always ends whole again.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LIFE, WORDS, createBubbleToy, type Direction } from '../src/lib/bubble.ts'

const front: Direction = [0, 0, 1], side: Direction = [0.8, 0, 0.6]
const run = (toy: ReturnType<typeof createBubbleToy>, seconds: number, each: () => void = () => {}, step = 1 / 60) => {
  for (let time = 0; time < seconds - 1e-6; time += step) {
    toy.pass(step)
    each()
  }
}
const TURN = Math.PI * 2

test('left alone it is whole, still, and the stamp is on the shirt', () => {
  const toy = createBubbleToy()
  run(toy, 3)
  const { hole, dent, spin, inkNew, press, word, yaw, pitch } = toy.now
  assert.deepEqual({ hole, dent, spin, inkNew, press, word, yaw, pitch }, { hole: 0, dent: 0, spin: 0, inkNew: 1, press: 1, word: 0, yaw: 0, pitch: 0 })
})
test('the film gives way under the hand, the shirt turns to it, and both come back', () => {
  const toy = createBubbleToy()
  toy.aim(side)
  run(toy, 1.5)
  assert.ok(toy.now.dent > 0.05, `dent ${toy.now.dent}`)
  assert.ok(toy.now.yaw > 0.15, `yaw ${toy.now.yaw}`)
  assert.ok(toy.now.touch[0] > 0.7)
  toy.aim(null)
  run(toy, 6)
  assert.ok(Math.abs(toy.now.dent) < 0.003 && Math.abs(toy.now.yaw) < 0.005 && toy.now.stir < 0.02)
})
test('a hand that moves makes waves, one that rests does not', () => {
  const toy = createBubbleToy(), still = createBubbleToy()
  still.aim(front)
  run(still, 2)
  let angle = 0
  run(toy, 2, () => toy.aim([Math.sin((angle += 0.05)) * 0.6, 0, 0.8]))
  assert.ok(toy.now.stir > still.now.stir * 3, `${toy.now.stir} and ${still.now.stir}`)
  assert.ok(toy.now.stir <= 1)
})
test('a click pops it. More clicks do not start it again: it runs to its end', () => {
  const toy = createBubbleToy(), alone = createBubbleToy()
  assert.equal(toy.pop(front), true)
  alone.pop(front)
  let more = 0
  run(toy, LIFE - 0.05, () => void (more += toy.pop(side) ? 1 : 0))
  run(alone, LIFE - 0.05)
  assert.equal(more, 0)
  assert.equal(toy.now.age, alone.now.age)
  run(toy, 0.2)
  assert.equal(toy.busy, false)
  assert.equal(toy.pop(front), true)
})
test('the film tears where it was clicked, is gone, and closes from below', () => {
  const toy = createBubbleToy()
  toy.pop(side)
  toy.pass(1 / 60)
  assert.deepEqual(toy.now.axis, side)
  let last = 0, gone = false
  run(toy, 0.6, () => {
    assert.ok(toy.now.hole >= last - 1e-9, 'only opens')
    last = toy.now.hole
    gone ||= toy.now.hole > Math.PI
  })
  assert.ok(gone, 'all of it is gone')
  run(toy, LIFE)
  assert.equal(toy.now.hole, 0)
})
test('the axis of the hole changes only while there is no film', () => {
  const toy = createBubbleToy()
  toy.pop(side)
  let axis = String(side)
  run(toy, LIFE, () => {
    if (String(toy.now.axis) === axis) return
    axis = String(toy.now.axis)
    assert.ok(toy.now.hole > Math.PI, `hole ${toy.now.hole}`)
  })
  assert.equal(axis, '0,1,0')
})
test('the shirt goes round once, without a jump, and faces the front again', () => {
  const toy = createBubbleToy()
  toy.pop(front)
  let last = 0, most = 0
  run(toy, LIFE + 0.1, () => {
    const way = Math.abs(toy.now.spin - last)
    if (way < 5) most = Math.max(most, way)
    else assert.ok(Math.abs(way - TURN) < 0.02, 'only a full turn may be dropped')
    last = toy.now.spin
  })
  assert.ok(most > 0.05 && most < 0.3, `fastest step ${most}`)
  assert.equal(toy.now.spin, 0)
})
test('every pop brings the next colour and the next word, and the new word comes only when the shirt is washed', () => {
  const toy = createBubbleToy()
  for (let i = 1; i <= WORDS.length; i++) {
    const before = toy.now.word
    toy.pop(front)
    run(toy, LIFE + 0.1, () => {
      const { word, inkNew, wash } = toy.now
      if (toy.busy && word !== before) assert.ok(wash <= -1.35, 'washed first')
      if (toy.busy && word === before) assert.equal(inkNew, 0)
    })
    assert.equal(toy.now.word, i % WORDS.length)
    assert.equal(toy.now.colour, i % WORDS.length)
    assert.equal(toy.now.inkNew, 1)
  }
})
test('the stamp says once that it has landed, also on a device with few pictures', () => {
  for (const step of [1 / 144, 1 / 60, 1 / 12, 0.4]) {
    const toy = createBubbleToy()
    toy.pop(front)
    let landed = 0
    run(toy, LIFE + 1, () => void (landed += toy.landed() ? 1 : 0), step)
    assert.equal(landed, 1, `step ${step}`)
  }
})
test('no value ever leaves its bounds, whatever a hand does and however long a picture takes', () => {
  const toy = createBubbleToy()
  for (let i = 0; i < 4000; i++) {
    const a = i * 1.7
    toy.aim(i % 90 < 60 ? [Math.sin(a) * 0.9, Math.cos(a * 0.7) * 0.4, 0.2] : null)
    if (i % 37 === 0) toy.pop(front)
    toy.pass([0, 1 / 60, 0.05, 0.9][i % 4])
    const { touch, axis, ...rest } = toy.now
    for (const [name, value] of [...Object.entries(rest), ...touch.map((v, k) => [`touch ${k}`, v] as const), ...axis.map((v, k) => [`axis ${k}`, v] as const)]) assert.ok(Number.isFinite(value as number), `${name} at ${i}`)
    assert.ok(Math.abs(rest.dent) < 0.3 && Math.abs(rest.wobble) < 0.3 && Math.abs(rest.yaw) < 1.2 && Math.abs(rest.pitch) < 1, JSON.stringify(rest))
    assert.ok(Math.abs(Math.hypot(...touch) - 1) < 1e-6)
  }
})
