import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRestarts } from '../src/lib/restart.ts'

test('a world that stops is built again: once the same, then lighter', () => {
  const next = createRestarts()
  assert.deepEqual([next(0), next(1000), next(2000)], ['again', 'lighter', 'lighter'])
})
test('it gives up when it stops again and again in a short time', () => {
  const next = createRestarts()
  for (const now of [0, 1000, 2000]) next(now)
  assert.equal(next(3000), 'stop')
})
test('a phone that takes the graphics away now and then never makes it give up', () => {
  const next = createRestarts()
  for (let minute = 0; minute < 30; minute++) assert.equal(next(minute * 61_000), 'again', String(minute))
})
