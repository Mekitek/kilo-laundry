import type { ComponentProps } from 'react'

/** A card of clear glass with the words of a scene. kiri and kanan: the side on a desktop. */
export function Sheet({ side, as: Tag = 'div', className = '', ...rest }: ComponentProps<'div'> & { side: 'kiri' | 'kanan' | 'penuh'; as?: 'div' | 'article' }) {
  return <Tag className={`lembar lembar-${side} ${className}`} {...rest} />
}
