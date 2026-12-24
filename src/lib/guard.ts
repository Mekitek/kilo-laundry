const WINDOW = 1.5
const LONG = 0.5
const MOST_STEPS = 4

/** Watches the time between frames. Says "softer" when the picture has to get less sharp, and "light" once, when even that is too slow. */
export function createGuard() {
  let time = 0, frames = 0, slow = 0, crawling = 0, steps = 0, done = false, before = 0
  return (dt: number): 'softer' | 'light' | null => {
    if (done || dt > LONG) return null
    time += dt
    frames++
    if (time < WINDOW) return null
    const fps = frames / time
    time = frames = 0
    slow = fps < 38 ? slow + 1 : 0
    crawling = fps < 24 ? crawling + 1 : 0
    if (steps === MOST_STEPS && crawling >= 2) {
      done = true
      return 'light'
    }
    // Some phones show 30 pictures a second at most. If the last step changed nothing there, more steps only blur.
    const capped = fps > 27 && before > 0 && fps < before * 1.08
    if (slow >= 2 && steps < MOST_STEPS && !capped) {
      before = fps
      slow = 0
      steps++
      return 'softer'
    }
    return null
  }
}
