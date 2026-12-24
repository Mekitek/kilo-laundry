import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' lets the same build run under /kilo-laundry/ on GitHub Pages and at any other address.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
