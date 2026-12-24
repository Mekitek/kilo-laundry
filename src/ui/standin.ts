type Picture = { remove: () => void }

/** The last picture of a 3D world that stops. It stays on the stage until the next world has drawn, so the loading screen is only for the first one. */
export function createStandIn() {
  let picture: Picture | null = null
  return {
    /** Nothing to look at yet. */
    empty: () => !picture,
    /** A world stops. Null: it had not drawn anything. */
    leave(last: Picture | null) {
      if (!last) return
      picture?.remove()
      picture = last
    },
    /** The next world has drawn. */
    arrive() {
      picture?.remove()
      picture = null
    },
  }
}
