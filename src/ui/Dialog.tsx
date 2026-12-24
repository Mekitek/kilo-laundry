import { useEffect, useRef, type ReactNode } from 'react'
import { isOutside } from '../lib/outside.ts'
import { playDrop } from '../sound/sound.ts'

/** A large piece of the same glass that rises over the page. Closes with Escape and with a tap beside it. */
export function Dialog({ open, onClose, name, title, children }: { open: boolean; onClose: () => void; name: string; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const box = ref.current!
    if (!open) return box.close()
    box.toggleAttribute('data-di-kaki', document.querySelector('.kaki')!.getBoundingClientRect().top < innerHeight)
    box.showModal()
  }, [open])
  return (
    <dialog ref={ref} className={`lapis kaca ${name}`} aria-labelledby={`${name}-judul`} onClose={onClose}
      onClick={(e) => {
        if (!isOutside(e.currentTarget.getBoundingClientRect(), { clientX: e.clientX, clientY: e.clientY, detail: e.detail })) return
        playDrop('tutup')
        onClose()
      }}>
      <h2 id={`${name}-judul`}>{title}</h2>
      {children}
    </dialog>
  )
}
