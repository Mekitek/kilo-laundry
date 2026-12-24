/**
 * How far a sheet has gone down behind the menu, 0 to 1.
 * left: pixels of scrolling until the place it stands on moves away. The way down is at most 45 percent of the screen, so a tall sheet stays readable for long.
 */
export function sunk(left: number, height: number, view: number): number {
  const way = Math.max(1, Math.min(height, view * 0.45))
  return Math.min(1, Math.max(0, 1 - left / way))
}
