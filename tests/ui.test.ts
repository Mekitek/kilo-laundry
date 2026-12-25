import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { overMax } from '../src/lib/kilo.ts'
import { isOutside } from '../src/lib/outside.ts'

test('overMax: tells only while the control still stands at the most it can', () => {
  assert.equal(overMax(45, 30), true)
  assert.equal(overMax(45, 12), false) // turned back with the knob on the machine
  assert.equal(overMax(30, 30), false)
  assert.equal(overMax(null, 30), false)
})
test('isOutside: a tap on the edge of the dialog itself does not close it', () => {
  const box = { left: 10, top: 100, right: 350, bottom: 600 }
  assert.equal(isOutside(box, { clientX: 14, clientY: 104 }), false)
  assert.equal(isOutside(box, { clientX: 180, clientY: 60 }), true)
  assert.equal(isOutside(box, { clientX: 355, clientY: 300 }), true)
  // A key press on a button gives a click at 0, 0. That is no tap beside the dialog.
  assert.equal(isOutside(box, { clientX: 0, clientY: 0, detail: 0 }), false)
})
test('no text comes and goes loose in the page: in a page that the browser translates, React can not take it away and everything breaks', () => {
  for (const name of fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.tsx'))) {
    assert.doesNotMatch(fs.readFileSync(`src/${name}`, 'utf8'), /\{[^{}\n]*&& ['`]/, name)
  }
})
test('no rule moves a thing with translate, rotate or scale and also sets transform: the build keeps only the transform', () => {
  for (const name of ['src/styles.css', 'src/loader/loader.css']) {
    const css = fs.readFileSync(name, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const [, rule, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) assert.ok(!(/(^|[;\s])(translate|rotate|scale)\s*:/.test(body) && /(^|[;\s])transform\s*:/.test(body)), `${name}: ${rule.trim()}`)
  }
})
