export type Mode = 'light' | '3d'

export function decideMode(i: { saved: Mode | null; webgl2: boolean; reducedMotion: boolean; saveData: boolean; failed: boolean }): Mode {
  if (!i.webgl2 || i.failed) return 'light'
  if (i.saved) return i.saved
  return i.reducedMotion || i.saveData ? 'light' : '3d'
}
