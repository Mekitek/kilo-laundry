import { useSpring } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

/** Number that runs to its new value. Based on the number ticker of Magic UI (MIT). */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  // React writes the first number only. After that the spring does, so the end value never flashes up first.
  const [first] = useState(value)
  const spring = useSpring(value, { damping: 34, stiffness: 420, mass: 0.7 })
  useEffect(() => spring.on('change', (n) => {
    if (ref.current) ref.current.textContent = format(n)
  }), [spring, format])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) spring.jump(value)
    else spring.set(value)
  }, [spring, value])
  return (
    <>
      <span ref={ref} aria-hidden="true">{format(first)}</span>
      <span key={value} className="sr-only">{format(value)}</span>
    </>
  )
}
