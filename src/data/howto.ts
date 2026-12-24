import type { Mode } from '../state/decideMode.ts'

export type Step = { title: string; text: string; sign: 'knob' | 'chat' | 'bag' }
/** Shown while there is no price list. In the light version the knob of the machine is only a picture. */
export const howTo = (mode: Mode): Step[] => [
  { title: 'Pilih kilo', text: `${mode === '3d' ? 'Putar kenop mesin' : 'Geser'} sampai beratnya kira-kira pas. Tidak perlu tepat.`, sign: 'knob' },
  { title: 'Kirim WhatsApp', text: 'Pesannya sudah tertulis. Pilih cabang, lalu tekan kirim.', sign: 'chat' },
  { title: 'Bawa ke cabang', text: 'Antar cucian di jam buka. Berat pastinya ditimbang di toko.', sign: 'bag' },
]
