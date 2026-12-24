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

/** Scene to show after switching between 3D and light. Scene 1, the dive, exists in 3D only. */
export function sceneAt(progress: number): number {
  const i = Math.min(6, Math.floor(progress + 0.1))
  return i === 1 ? 2 : i
}
