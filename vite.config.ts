import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { withoutScript } from './src/lib/withoutScript.ts'

/** Tells index.html the built names of the app and of the 3D code, so that they load at once and not one after the other. */
const worldFirst: Plugin = {
  name: 'world-first',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => {
      const files = Object.values(bundle ?? {}).filter((file) => file.type === 'chunk'), built = (name: string) => files.find((file) => file.name === name)
      const app = built('start'), world = built('world')?.fileName, now = app ? [app.fileName, ...app.imports].filter((name) => !html.includes(name)) : []
      return html.replace('%world%', world ? `./${world}` : '').replace('<!--mulai-->', now.map((name) => `<link rel="modulepreload" crossorigin href="./${name}">`).join(''))
    },
  },
}

/** The style of the loading screen travels inside index.html, so it is there with the first picture. */
const loaderFirst: Plugin = {
  name: 'loader-first',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const css = fs.readFileSync(new URL('./src/loader/loader.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '')
      return html.replace('<!--muat-gaya-->', () => `<style>${css}</style>`)
    },
  },
}

/** Prices, hours and numbers as plain text, from the same data as the page. */
const plainFacts: Plugin = { name: 'plain-facts', transformIndexHtml: (html) => html.replace('<!--fakta-->', withoutScript) }

// base './' lets the same build run under /kilo-laundry/ on GitHub Pages and at any other address.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), worldFirst, loaderFirst, plainFacts],
})
