// Drawn for this page. No icon pack.
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const Chat = () => (
  <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
    <path {...line} d="M5 27l2-6a12 10.500 0 1 1 5 4.300z" />
    <path {...line} d="M11.500 15h.1M16 15h.1M20.500 15h.1" strokeWidth={3.6} />
  </svg>
)
export const Minus = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path {...line} d="M5 12h14" /></svg>
)
export const Plus = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path {...line} d="M5 12h14M12 5v14" /></svg>
)
/** Signs in the style of a care label: knob, message, bag at the door. */
export const KnobSign = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <path {...line} d="M12 48a26 26 0 1 1 40 0" strokeDasharray="0.1 7.500" />
    <circle {...line} cx="32" cy="34" r="16" />
    <path {...line} d="M32 34l7-9" />
  </svg>
)
export const ChatSign = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <path {...line} d="M9 55l4-12a24 21 0 1 1 10 8.500z" />
    <path {...line} d="M22 27h21M22 36h13" />
  </svg>
)
export const BagSign = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <path {...line} d="M14 24c-4 9-5 19-2 30h40c3-11 2-21-2-30z" />
    <path {...line} d="M14 24c5-4 6-9 4-14M50 24c-5-4-6-9-4-14M18 10c9 4 19 4 28 0M14 24c11 5 25 5 36 0" />
    <path {...line} d="M26 42c4-3 8 3 12 0" />
  </svg>
)
