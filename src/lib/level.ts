/** full = refraction, soft focus and big shadows. phone = same shapes and colours, drawn once. */
export type Level = 'phone' | 'full'

/** Phones, narrow windows and small processors start with the lighter pictures. The start script in index.html asks the same (tests/boot.test.ts). */
export const startLevel = ({ coarse, width, cores = 8 }: { coarse: boolean; width: number; cores?: number }): Level => (coarse || width < 900 || cores < 6 ? 'phone' : 'full')
