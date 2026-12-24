import { useEffect, useRef, type ReactNode } from 'react'
import { isOutside } from '../lib/outside.ts'

/** Deep water that rises over the page. Closes with Escape and with a tap beside it. */
export function Dialog({ open, onClose, name, title, children }: { open: boolean; onClose: () => void; name: string; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])
  return (
    <dialog ref={ref} className={`lapis ${name}`} aria-labelledby={`${name}-judul`} onClose={onClose}
      onClick={(e) => isOutside(e.currentTarget.getBoundingClientRect(), { clientX: e.clientX, clientY: e.clientY, detail: e.detail }) && onClose()}>
      <h2 id={`${name}-judul`}>{title}</h2>
      {children}
    </dialog>
  )
}
