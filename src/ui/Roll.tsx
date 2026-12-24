import type { ReactNode } from 'react'

/** The words of a button. When water fills it (styles.css) they roll up, and white ones come with the water. */
export const Roll = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span className={`gulung ${className}`}><span>{children}</span><span aria-hidden="true">{children}</span></span>
)
