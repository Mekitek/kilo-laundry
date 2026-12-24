// Small on purpose. The app keeps a slow phone busy for more than a second, so the loading screen has to be on the screen first.
import { openApp } from './loader/open.ts'
import './styles.css'

declare global {
  interface Window {
    /** Done when the loading screen is on the screen. Set by the start script in index.html, only when it is shown. */
    pintu?: Promise<void>
  }
}
const LONGEST_WAIT = 1500
if (window.pintu) await Promise.race([window.pintu, new Promise((done) => setTimeout(done, LONGEST_WAIT))])
await openApp(() => import('./start.tsx'), document.documentElement)
