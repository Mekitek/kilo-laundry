import { useCallback, useState } from 'react'
import { decideMode, type Mode } from './decideMode.ts'

const KEY = 'kilo-laundry-tampilan'
const readSaved = (): Mode | null => {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === '3d' ? value : null
  } catch {
    return null
  }
}
function hasWebgl2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
const device = () => ({
  webgl2: hasWebgl2(),
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  saveData: (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true,
})

export function useMode() {
  const [facts] = useState(device)
  const [saved, setSaved] = useState(readSaved)
  const [failed, setFailed] = useState(false)
  const setMode = useCallback((mode: Mode) => {
    setFailed(false)
    setSaved(mode)
    try {
      localStorage.setItem(KEY, mode)
    } catch {
      // Private browsing: the choice lasts for this visit only.
    }
  }, [])
  /** 3D stopped or is too slow: light version for this visit, without touching the saved choice. */
  const fail = useCallback(() => setFailed(true), [])
  return { mode: decideMode({ ...facts, saved, failed }), can3d: facts.webgl2, failed, setMode, fail }
}
