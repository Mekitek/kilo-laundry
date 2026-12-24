/** Scroll position as scenes: 3.5 = half way through the fourth section. The page end is the last full step. Hidden sections (height 0) do not count. */
export function progressAt(scrollY: number, tops: number[], heights: number[], viewport: number): number {
  const last = heights.length - 1
  if (!heights[last]) return 0
  const end = tops[last] + heights[last] - viewport
  if (scrollY >= end) return heights.length
  if (scrollY <= 0) return 0
  let i = last
  while (i > 0 && (!heights[i] || scrollY < tops[i])) i--
  const length = i === last ? end - tops[i] : heights[i]
  return i + Math.min(1, Math.max(0, (scrollY - tops[i]) / length))
}

/** The other way round: where to scroll for a place in the trip. */
export function scrollAt(progress: number, tops: number[], heights: number[], viewport: number): number {
  const last = heights.length - 1, i = Math.min(last, Math.floor(progress))
  return tops[i] + (progress - i) * (heights[i] - (i === last ? viewport : 0))
}

/** Scene to show after switching between 3D and light. Scene 1, the dive, exists in 3D only. */
export function sceneAt(progress: number): number {
  const i = Math.min(6, Math.floor(progress + 0.1))
  return i === 1 ? 2 : i
}

/** The knob of the machine can be turned only at the counter. Elsewhere a finger there must scroll the page. */
export const knobLive = (progress: number) => progress > 2.9 && progress < 3.7
