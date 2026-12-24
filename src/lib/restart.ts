const RECENT = 60_000, MOST = 3

/**
 * The graphics chip can stop the 3D world at any time, and phones do that to pages in the background. Then it is built again: once
 * the same, then lighter. "stop" only when it fails again and again within a minute.
 */
export function createRestarts() {
  let recent: number[] = []
  return (now: number): 'again' | 'lighter' | 'stop' => {
    recent = [...recent.filter((time) => now - time < RECENT), now]
    return recent.length === 1 ? 'again' : recent.length <= MOST ? 'lighter' : 'stop'
  }
}
