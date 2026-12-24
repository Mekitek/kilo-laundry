import { useEffect, useRef, type ReactNode } from 'react'
import { isOutside } from '../lib/outside.ts'
import { playDrop } from '../sound/sound.ts'
import { overPage } from '../trip/trip.ts'

/** A large piece of the same glass that rises over the page. Closes with Escape, with a tap beside it and with the back button of the browser. */
export function Dialog({ open, onClose, name, title, children }: { open: boolean; onClose: () => void; name: string; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), byLink = useRef(false)
  useEffect(() => {
    const box = ref.current!
    if (!open) return box.close()
    box.toggleAttribute('data-di-kaki', document.querySelector('.kaki')!.getBoundingClientRect().top < innerHeight)
    box.showModal()
    byLink.current = false
    const closed = overPage()
    return () => closed(byLink.current)
  }, [open])
  return (
    <dialog ref={ref} className={`lapis kaca ${name}`} aria-labelledby={`${name}-judul`} onClose={onClose}
      onClick={(e) => {
        byLink.current = (e.target as Element).closest('a') !== null
        if (!isOutside(e.currentTarget.getBoundingClientRect(), { clientX: e.clientX, clientY: e.clientY, detail: e.detail })) return
        playDrop('tutup')
        onClose()
      }}>
      <h2 id={`${name}-judul`}>{title}</h2>
      {children}
    </dialog>
  )
}
