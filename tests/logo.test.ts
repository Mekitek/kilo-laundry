import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { insideFiles } from '../scripts/inside.ts'

const sources = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((name) => /\.tsx?$/.test(name)).map((name) => fs.readFileSync(`src/${name}`, 'utf8'))

test('the logo of the shop is drawn with lines only: sharp in every size, and no letter needs a font', () => {
  const logo = fs.readFileSync('public/logo.svg', 'utf8')
  assert.match(logo, /<title>Kilo Laundry<\/title>/)
  assert.doesNotMatch(logo, /<image|<text|<script|href=/)
  for (const colour of ['#7bd3de', '#387df4', '#f7d5dd', '#efb6a9', '#e7b767', '#4183e4', '#2b5dae']) assert.ok(logo.includes(colour), colour)
  assert.ok(logo.length < 9000, `${logo.length} characters`)
})
test('the page that is one single file holds every picture the app asks for by name', () => {
  const asked = sources.flatMap((code) => [...code.matchAll(/\bfile\('([^']+)'\)/g)].map((found) => found[1]))
  assert.ok(asked.includes('logo.svg'))
  for (const name of asked) assert.ok(insideFiles().includes(name), name)
})
