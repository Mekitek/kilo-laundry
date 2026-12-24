/** Scroll position as scenes: 3.5 = half way through the fourth section. The page end is the last full step. */
export function progressAt(scrollY: number, tops: number[], heights: number[], viewport: number): number {
  const last = heights.length - 1
  if (!heights[last]) return 0
  const end = tops[last] + heights[last] - viewport
  if (scrollY >= end) return heights.length
  if (scrollY <= 0) return 0
  let i = last
  while (i > 0 && scrollY < tops[i]) i--
  const length = i === last ? end - tops[i] : heights[i]
  return i + Math.min(1, Math.max(0, (scrollY - tops[i]) / length))
}

/** The trip is over at the foot of the page, but it is a place too: 7 and a little more. So many CSS pixels are one step there. */
const FOOT = 1e4
/** Where the visitor is, also at the foot of the page. */
export function spotAt(scrollY: number, tops: number[], heights: number[], viewport: number): number {
  const progress = progressAt(scrollY, tops, heights, viewport)
  return progress < heights.length ? progress : progress + Math.max(0, scrollY - scrollAt(progress, tops, heights, viewport)) / FOOT
}

/** The other way round: where to scroll for a spot. */
export function scrollAt(spot: number, tops: number[], heights: number[], viewport: number): number {
  const last = heights.length - 1, progress = Math.min(heights.length, spot), i = Math.min(last, Math.floor(progress))
  return tops[i] + (progress - i) * (heights[i] - (i === last ? viewport : 0)) + (spot - progress) * FOOT
}

/** The knob of the machine can be turned only at the counter. Elsewhere a finger there must scroll the page. */
export const knobLive = (progress: number) => progress > 2.9 && progress < 3.7
