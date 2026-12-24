/** A real tap beside the box. A key press also makes a click, with detail 0 and no place. */
export const isOutside = (box: { left: number; top: number; right: number; bottom: number }, tap: { clientX: number; clientY: number; detail?: number }) =>
  tap.detail !== 0 && (tap.clientX < box.left || tap.clientX > box.right || tap.clientY < box.top || tap.clientY > box.bottom)
