import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Tells the start script in index.html the built name of the 3D code, so that it loads together with the app and not after it. */
const worldFirst: Plugin = {
  name: 'world-first',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => {
      const world = Object.values(bundle ?? {}).find((file) => file.type === 'chunk' && file.name === 'world')
      return html.replace('%world%', world ? `./${world.fileName}` : '')
    },
  },
}

// base './' lets the same build run under /kilo-laundry/ on GitHub Pages and at any other address.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), worldFirst],
})
