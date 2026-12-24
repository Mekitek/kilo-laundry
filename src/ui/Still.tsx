import { file } from '../lib/file.ts'

/** Picture of our own 3D scene, for the light version and while 3D loads. */
export function Still({ name, first = false, className = 'gambar' }: { name: string; first?: boolean; className?: string }) {
  const at = (shape: string) => file(`stills/${name}-${shape}.webp`)
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet={at('tinggi')} />
      <img src={at('lebar')} alt="" className={className} decoding="async" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} />
    </picture>
  )
}
