import { useEffect, useRef, type ComponentProps } from 'react'
import type { Mode } from '../state/decideMode.ts'
import { holdSheet } from '../trip/sheets.ts'

/** Words of a scene. The water gets deep behind them, no box. kiri and kanan: the side on a desktop. It rises with the scene and sinks behind the menu. */
export function Sheet({ mode, water = 'laut', side, stays = false, as: Tag = 'div', className = '', ...rest }: ComponentProps<'div'> & { mode: Mode; water?: 'laut' | 'busa' | 'senja'; side: 'kiri' | 'kanan' | 'penuh'; stays?: boolean; as?: 'div' | 'article' }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (mode === '3d' && !stays ? holdSheet(ref.current!) : undefined), [mode, stays])
  return <Tag ref={ref} className={`lembar air-${water} lembar-${side} ${className}`} {...rest} />
}
