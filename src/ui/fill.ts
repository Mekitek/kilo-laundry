/** A mouse fills a button with water while it is over it. A finger has no "over": there a tap fills it for this long, in milliseconds. */
const FULL = 650

export function fillOnTap() {
  const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>()
  const drain = (button: HTMLElement) => {
    clearTimeout(timers.get(button))
    timers.delete(button)
    delete button.dataset.isi
  }
  const down = ({ target, pointerType }: PointerEvent) => {
    const button = pointerType !== 'mouse' && target instanceof Element ? target.closest<HTMLElement>('.tombol') : null
    if (!button) return
    clearTimeout(timers.get(button))
    button.dataset.isi = ''
    timers.set(button, setTimeout(() => drain(button), FULL))
  }
  // The finger scrolls the page instead.
  const cancel = () => [...timers.keys()].forEach(drain)
  addEventListener('pointerdown', down, true)
  addEventListener('pointercancel', cancel)
  return () => {
    cancel()
    removeEventListener('pointerdown', down, true)
    removeEventListener('pointercancel', cancel)
  }
}
