import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStandIn } from '../src/ui/standin.ts'

const picture = () => ({ gone: 0, remove() { this.gone++ } })

test('stage: the loading screen is only for a stage without a picture', () => {
  const stage = createStandIn()
  assert.equal(stage.empty(), true)
  stage.leave(picture())
  assert.equal(stage.empty(), false, 'a world that is built again must not bring the loading screen back')
})

test('stage: the last picture stays until the next world is there', () => {
  const stage = createStandIn(), last = picture()
  stage.leave(last)
  assert.equal(last.gone, 0)
  stage.arrive()
  assert.equal(last.gone, 1)
  assert.equal(stage.empty(), true)
  stage.arrive()
  assert.equal(last.gone, 1)
})

test('stage: a world that stops before it has drawn leaves the older picture alone', () => {
  const stage = createStandIn(), last = picture()
  stage.leave(last)
  stage.leave(null)
  assert.equal(last.gone, 0)
  assert.equal(stage.empty(), false)
  const newer = picture()
  stage.leave(newer)
  assert.equal(last.gone, 1, 'two pictures would lie on top of each other')
  assert.equal(newer.gone, 0)
})
