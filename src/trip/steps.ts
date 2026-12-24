// Every jump is one step in the history of the browser. Its back button leads through the page then, to the very spot that was left.
// A window over the page is a step too, so that the back button closes it and does not leave the page.

/** up: water climbs over the old place. down: it falls, and the place from before is there again. */
export type Way = 'up' | 'down'
type Note = { step: number; place: number }
type Notes = Pick<History, 'state' | 'pushState' | 'replaceState'>

function readNote(state: unknown): Note | null {
  const { step, place } = Object(state) as Partial<Note>
  return Number.isInteger(step) && typeof place === 'number' && place >= 0 && place < 8 ? { step: step!, place } : null
}

/** Somebody who stands there already only glides to where the scene begins. */
export const jumpNeeded = (place: number, scene: number) => Math.abs(place - scene) >= 0.6

export function createSteps(history: Notes) {
  /** The step that is on the screen, and the spots that were left with the back and forward button: nothing can be written there any more. */
  let now = 0
  /** This step belongs to a window over the page. */
  let over = false
  const left = new Map<number, number>()
  // A page in a strict frame may not write into the history. Then the back button does what it always did.
  const write = (how: 'pushState' | 'replaceState', note: Note, address?: string) => {
    try {
      history[how](note, '', address)
    } catch {}
  }
  /** A new step takes the place of all that lay ahead. */
  const next = () => {
    for (const step of left.keys()) if (step > now) left.delete(step)
    now++
  }
  return {
    start(place: number) {
      now = readNote(history.state)?.step ?? 0
      write('replaceState', { step: now, place })
    },
    /** A window opens. from: where the visitor stands. */
    open(from: number) {
      if (over) return void left.set(now - 1, from)
      write('replaceState', { step: now, place: from })
      left.delete(now)
      next()
      write('pushState', { step: now, place: from })
      over = true
    },
    /** It closes. true: its step is still there, and the browser has to go back by one. */
    close: () => over && readNote(history.state)?.step === now,
    /** scene: where the jump goes. from: where the visitor stands. */
    jump(id: string, scene: number, from: number) {
      if (over) {
        // A link in the window was used and nobody went back: the jump takes that step.
        over = false
        left.set(now - 1, from)
        return write('replaceState', { step: now, place: scene }, `#${id}`)
      }
      write('replaceState', { step: now, place: from })
      left.delete(now)
      next()
      write('pushState', { step: now, place: scene }, `#${id}`)
    },
    /** The browser has gone to another step. Where that is, or null when it finds the way alone. from: where the visitor stood until now. */
    arrive(state: unknown, from: number): { place: number; way: Way } | null {
      const note = readNote(state)
      if (note?.step === now) return null
      over = false
      left.set(now, from)
      if (!note) {
        next()
        write('replaceState', { step: now, place: from })
        return null
      }
      const way = note.step < now ? 'down' : 'up', place = left.get(note.step) ?? note.place
      now = note.step
      return { place, way }
    },
  }
}
