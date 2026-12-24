/** Phones with a 120 or 144 Hz screen would draw twice as much for no visible gain, only heat. ms = time since the last drawn picture. */
export const skipFrame = (ms: number) => ms < 9.8
