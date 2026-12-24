type Point = { x: number; y: number }
/**
 * How far a drag turns the knob, in pixels. from = finger relative to the middle of the knob, move = its last step.
 * Moving around the knob turns it like a real one. Moving straight across it works like a slider: right and up add.
 */
export function knobTurn(from: Point, move: Point): number {
  const r = Math.hypot(from.x, from.y), length = Math.hypot(move.x, move.y)
  const around = r > 8 ? (from.x * move.y - from.y * move.x) / r : 0
  return Math.abs(around) >= length * 0.6 ? around : move.x - move.y
}
