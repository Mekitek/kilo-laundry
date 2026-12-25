// The file that measures itself on a real phone: npm run one-file -- [path] --ukur
import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error A plain script: it goes into the page as it is.
import { tally } from '../scripts/ukur.js'

test('tally: pictures a second, share of late ones, longest gap', () => {
  const smooth = tally(Array(120).fill(1000 / 60))
  assert.deepEqual(smooth, { fps: 60, late: 0, worst: 17 })
  const jolts = tally([...Array(97).fill(1000 / 60), 50, 33.4, 120])
  assert.deepEqual([jolts.late, jolts.worst], [3, 120])
  assert.ok(jolts.fps < 60 && jolts.fps > 50)
})
test('tally: a scene that nobody saw has no numbers', () => assert.deepEqual(tally([]), { fps: 0, late: 0, worst: 0 }))
